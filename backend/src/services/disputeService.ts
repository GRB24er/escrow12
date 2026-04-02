import { Dispute } from '../models/Dispute';
import { DisputeMessage } from '../models/DisputeMessage';
import { Transaction } from '../models/Transaction';
import { User } from '../models/User';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors';

function generateDisputeNumber(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `DSP-${date}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function open(userId: string, data: {
  transactionId: string; reason: string; category: string;
  desiredResolution: string; desiredAmount?: number;
}) {
  const txn = await Transaction.findById(data.transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();
  if (buyerId !== userId && sellerId !== userId) {
    throw new ForbiddenError('Only transaction parties can open a dispute');
  }
  if (['draft', 'cancelled', 'completed', 'refunded'].includes(txn.status)) {
    throw new BadRequestError(`Cannot dispute a transaction with status: ${txn.status}`);
  }

  const existing = await Dispute.findOne({
    transaction_id: data.transactionId,
    status: { $nin: ['closed', 'resolved_buyer', 'resolved_seller', 'resolved_split'] },
  });
  if (existing) throw new BadRequestError('An active dispute already exists for this transaction');

  const dispute = await Dispute.create({
    dispute_number: generateDisputeNumber(),
    transaction_id: data.transactionId,
    opened_by: userId,
    category: data.category,
    reason: data.reason,
    desired_resolution: data.desiredResolution,
    desired_amount: data.desiredAmount,
  });

  txn.status = 'disputed';
  await txn.save();

  await DisputeMessage.create({
    dispute_id: dispute._id,
    user_id: userId,
    message: data.reason,
  });

  logger.info('Dispute opened', { id: dispute._id, transactionId: data.transactionId });
  return dispute;
}

export async function getById(id: string, userId: string, role: string) {
  const dispute = await Dispute.findById(id)
    .populate('transaction_id', 'title amount buyer_id seller_id')
    .populate('opened_by', 'email first_name')
    .populate('assigned_arbiter_id', 'email first_name');

  if (!dispute) throw new NotFoundError('Dispute not found');

  const txn = dispute.transaction_id as any;
  const buyerId = txn?.buyer_id?.toString();
  const sellerId = txn?.seller_id?.toString();
  const openedById = (dispute.opened_by as any)?._id?.toString();

  if (role !== 'admin' && role !== 'arbiter' &&
      buyerId !== userId && sellerId !== userId && openedById !== userId) {
    throw new ForbiddenError('Access denied');
  }

  const result = dispute.toObject() as any;
  return {
    ...result,
    id: result._id,
    transaction_title: txn?.title,
    transaction_amount: String(txn?.amount || 0),
    buyer_id: buyerId,
    seller_id: sellerId,
    opened_by_email: (dispute.opened_by as any)?.email,
    opened_by_name: (dispute.opened_by as any)?.first_name,
    arbiter_email: (dispute.assigned_arbiter_id as any)?.email,
    arbiter_name: (dispute.assigned_arbiter_id as any)?.first_name,
    opened_by: openedById,
  };
}

export async function list(userId: string, role: string, filters: {
  status?: string; page?: number; limit?: number;
}) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const skip = (page - 1) * limit;

  // For non-admin, we need to find disputes where user is a party
  let query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;

  if (role !== 'admin' && role !== 'arbiter') {
    // Find transactions where user is buyer or seller
    const userTxns = await Transaction.find({
      $or: [{ buyer_id: userId }, { seller_id: userId }],
    }).select('_id');
    const txnIds = userTxns.map(t => t._id);
    query.$or = [
      { transaction_id: { $in: txnIds } },
      { opened_by: userId },
    ];
  }

  const [total, data] = await Promise.all([
    Dispute.countDocuments(query),
    Dispute.find(query)
      .populate('transaction_id', 'title amount')
      .sort({ created_at: -1 })
      .skip(skip).limit(limit).lean(),
  ]);

  const mapped = data.map((d: any) => ({
    ...d,
    id: d._id,
    transaction_title: d.transaction_id?.title,
    transaction_amount: String(d.transaction_id?.amount || 0),
    transaction_id: d.transaction_id?._id?.toString(),
  }));

  return { data: mapped, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function addMessage(disputeId: string, userId: string, role: string, message: string, attachmentUrl?: string) {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute) throw new NotFoundError('Dispute not found');

  const txn = await Transaction.findById(dispute.transaction_id);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();
  if (role !== 'admin' && role !== 'arbiter' &&
      buyerId !== userId && sellerId !== userId && dispute.opened_by.toString() !== userId) {
    throw new ForbiddenError('Access denied');
  }

  return DisputeMessage.create({
    dispute_id: disputeId,
    user_id: userId,
    message,
    is_internal: role === 'admin' || role === 'arbiter',
    attachment_url: attachmentUrl,
  });
}

export async function assignArbiter(disputeId: string, arbiterId: string) {
  const arbiter = await User.findOne({ _id: arbiterId, role: 'arbiter' });
  if (!arbiter) throw new NotFoundError('Arbiter not found');

  const dispute = await Dispute.findByIdAndUpdate(
    disputeId,
    { assigned_arbiter_id: arbiterId, status: 'under_review' },
    { new: true }
  );
  if (!dispute) throw new NotFoundError('Dispute not found');

  logger.info('Arbiter assigned', { disputeId, arbiterId });
  return dispute;
}

export async function resolve(disputeId: string, resolverId: string, data: {
  resolution: string; buyerAmount?: number; sellerAmount?: number; notes?: string;
}) {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute) throw new NotFoundError('Dispute not found');

  if (['closed', 'resolved_buyer', 'resolved_seller', 'resolved_split'].includes(dispute.status)) {
    throw new BadRequestError('Dispute already resolved');
  }

  dispute.status = data.resolution;
  dispute.resolution_notes = data.notes;
  dispute.buyer_refund_amount = data.buyerAmount || 0;
  dispute.seller_amount = data.sellerAmount || 0;
  dispute.resolved_at = new Date();
  await dispute.save();

  const newTxnStatus = data.resolution === 'resolved_buyer' ? 'refunded' : 'completed';
  await Transaction.updateOne({ _id: dispute.transaction_id }, { status: newTxnStatus });

  await DisputeMessage.create({
    dispute_id: disputeId,
    user_id: resolverId,
    message: `Dispute resolved: ${data.resolution}. ${data.notes || ''}`,
  });

  logger.info('Dispute resolved', { disputeId, resolution: data.resolution });
  return dispute;
}

export async function escalate(disputeId: string, userId: string) {
  const dispute = await Dispute.findOneAndUpdate(
    { _id: disputeId, status: { $nin: ['closed', 'resolved_buyer', 'resolved_seller', 'resolved_split'] } },
    { status: 'escalated' },
    { new: true }
  );
  if (!dispute) throw new NotFoundError('Dispute not found or already resolved');
  logger.info('Dispute escalated', { disputeId, userId });
  return dispute;
}

export async function getMessages(disputeId: string, userId: string, role: string) {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute) throw new NotFoundError('Dispute not found');

  const txn = await Transaction.findById(dispute.transaction_id);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();
  if (role !== 'admin' && role !== 'arbiter' &&
      buyerId !== userId && sellerId !== userId && dispute.opened_by.toString() !== userId) {
    throw new ForbiddenError('Access denied');
  }

  const filter: Record<string, unknown> = { dispute_id: disputeId };
  if (role !== 'admin' && role !== 'arbiter') filter.is_internal = false;

  const msgs = await DisputeMessage.find(filter)
    .populate('user_id', 'first_name last_name role')
    .sort({ created_at: 1 }).lean();

  return msgs.map((m: any) => ({
    ...m,
    id: m._id,
    first_name: m.user_id?.first_name,
    last_name: m.user_id?.last_name,
    user_role: m.user_id?.role,
    user_id: m.user_id?._id?.toString(),
  }));
}
