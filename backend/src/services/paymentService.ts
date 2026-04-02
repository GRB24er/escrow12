import Stripe from 'stripe';
import { Transaction } from '../models/Transaction';
import { PaymentLedger } from '../models/PaymentLedger';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError, PaymentError } from '../utils/errors';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2024-06-20' as Stripe.LatestApiVersion });
const FEE_RATE = 0.035;

export function calculateFees(amount: number) {
  const escrowFee = parseFloat((amount * FEE_RATE).toFixed(2));
  return { escrowFee, total: parseFloat((amount + escrowFee).toFixed(2)) };
}

export async function createPaymentIntent(transactionId: string, userId: string) {
  const txn = await Transaction.findById(transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');
  if (txn.buyer_id?.toString() !== userId) throw new BadRequestError('Only the buyer can fund a transaction');
  if (txn.status !== 'awaiting_funding' && txn.status !== 'draft') {
    throw new BadRequestError('Transaction is not awaiting funding');
  }

  const { total } = calculateFees(txn.amount);
  const amountCents = Math.round(total * 100);

  const intent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: txn.currency.toLowerCase(),
    metadata: { transactionId: txn._id.toString(), transactionNumber: txn.transaction_number, buyerId: userId },
    description: `Escrow: ${txn.title} (${txn.transaction_number})`,
  });

  txn.stripe_payment_intent_id = intent.id;
  txn.status = 'awaiting_funding';
  await txn.save();

  await PaymentLedger.create({
    transaction_id: transactionId,
    type: 'escrow_funding',
    amount: total,
    currency: txn.currency,
    from_user_id: userId,
    stripe_payment_id: intent.id,
    status: 'pending',
    description: 'Escrow funding',
  });

  logger.info('Payment intent created', { transactionId, intentId: intent.id });
  return { clientSecret: intent.client_secret, amount: total, currency: txn.currency };
}

export async function confirmPayment(paymentIntentId: string) {
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (intent.status !== 'succeeded') throw new PaymentError('Payment not yet confirmed');

  const txnId = intent.metadata.transactionId;

  await Transaction.updateOne({ _id: txnId }, { status: 'funded', funded_at: new Date() });
  await PaymentLedger.updateOne(
    { transaction_id: txnId, stripe_payment_id: paymentIntentId },
    { status: 'completed' }
  );

  logger.info('Payment confirmed', { transactionId: txnId });
  return { transactionId: txnId };
}

export async function releaseFunds(transactionId: string) {
  const txn = await Transaction.findById(transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');
  if (!['approved', 'releasing'].includes(txn.status)) {
    throw new BadRequestError('Transaction must be approved before releasing funds');
  }
  if (!txn.seller_id) throw new BadRequestError('No seller assigned');

  await PaymentLedger.create({
    transaction_id: transactionId,
    type: 'escrow_release',
    amount: txn.amount,
    currency: txn.currency,
    to_user_id: txn.seller_id,
    status: 'completed',
    description: 'Funds released to seller',
  });

  if (txn.escrow_fee > 0) {
    await PaymentLedger.create({
      transaction_id: transactionId,
      type: 'fee',
      amount: txn.escrow_fee,
      currency: txn.currency,
      status: 'completed',
      description: 'Escrow service fee',
    });
  }

  txn.status = 'completed';
  txn.completed_at = new Date();
  await txn.save();

  logger.info('Funds released', { transactionId, amount: txn.amount });
  return { transactionId, amount: txn.amount, status: 'completed' };
}

export async function refundPayment(transactionId: string, amount?: number) {
  const txn = await Transaction.findById(transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');
  if (!txn.stripe_payment_intent_id) throw new BadRequestError('No payment found');

  const refundAmount = amount || txn.amount + txn.escrow_fee;
  const refundCents = Math.round(refundAmount * 100);

  const refund = await stripe.refunds.create({
    payment_intent: txn.stripe_payment_intent_id,
    amount: refundCents,
  });

  await PaymentLedger.create({
    transaction_id: transactionId,
    type: 'refund',
    amount: refundAmount,
    currency: txn.currency,
    to_user_id: txn.buyer_id,
    stripe_payment_id: refund.id,
    status: 'completed',
    description: 'Refund issued',
  });

  txn.status = 'refunded';
  await txn.save();

  logger.info('Refund processed', { transactionId, amount: refundAmount });
  return { transactionId, refundAmount, refundId: refund.id };
}

export async function handleWebhook(event: Stripe.Event) {
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const intent = event.data.object as Stripe.PaymentIntent;
      await confirmPayment(intent.id);
      break;
    }
    case 'payment_intent.payment_failed': {
      const intent = event.data.object as Stripe.PaymentIntent;
      const txnId = intent.metadata.transactionId;
      if (txnId) {
        await PaymentLedger.updateOne(
          { transaction_id: txnId, stripe_payment_id: intent.id },
          { status: 'failed' }
        );
      }
      logger.warn('Payment failed', { intentId: intent.id });
      break;
    }
    default:
      logger.debug('Unhandled webhook event', { type: event.type });
  }
}

export async function getLedger(transactionId: string) {
  return PaymentLedger.find({ transaction_id: transactionId })
    .populate('from_user_id', 'email')
    .populate('to_user_id', 'email')
    .sort({ created_at: 1 }).lean();
}
