import { Router, Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import { authenticate, authorize } from '../../middleware/auth';
import { auditLog } from '../../middleware/auditLog';
import { paymentLimiter } from '../../middleware/rateLimiter';
import { AuthRequest, UserRole } from '../../types';
import * as paymentService from '../../services/paymentService';

const router = Router();

router.post('/create-intent', authenticate, paymentLimiter, auditLog('create_payment', 'payment'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await paymentService.createPaymentIntent(req.body.transactionId, req.user!.id);
      res.status(201).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

router.post('/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2024-06-20' as Stripe.LatestApiVersion });
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
    await paymentService.handleWebhook(event);
    res.status(200).json({ received: true });
  } catch (err) { next(err); }
});

router.get('/ledger/:transactionId', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const ledger = await paymentService.getLedger(req.params.transactionId);
    res.status(200).json({ success: true, data: ledger });
  } catch (err) { next(err); }
});

router.post('/:transactionId/release', authenticate, authorize(UserRole.ADMIN, UserRole.ARBITER),
  auditLog('release_funds', 'payment'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await paymentService.releaseFunds(req.params.transactionId);
      res.status(200).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

router.post('/:transactionId/refund', authenticate, authorize(UserRole.ADMIN, UserRole.ARBITER),
  auditLog('refund_payment', 'payment'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await paymentService.refundPayment(req.params.transactionId, req.body.amount);
      res.status(200).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

export default router;
