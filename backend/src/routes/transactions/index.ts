import { Router, Response, NextFunction } from 'express';
import { authenticate, requireVerifiedEmail, requireKyc } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { auditLog } from '../../middleware/auditLog';
import { createTransactionSchema, updateTransactionStatusSchema, paginationSchema } from '../../validators';
import { AuthRequest } from '../../types';
import * as transactionService from '../../services/transactionService';

const router = Router();
router.use(authenticate);

router.post('/', requireVerifiedEmail, requireKyc, validate(createTransactionSchema),
  auditLog('create_transaction', 'transaction'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const txn = await transactionService.create(req.user!.id, req.body);
      res.status(201).json({ success: true, data: txn });
    } catch (err) { next(err); }
  }
);

router.get('/', validate(paginationSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await transactionService.list(req.user!.id, req.user!.role, req.query as any);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const txn = await transactionService.getById(req.params.id, req.user!.id, req.user!.role);
    res.status(200).json({ success: true, data: txn });
  } catch (err) { next(err); }
});

router.put('/:id/status', validate(updateTransactionStatusSchema), auditLog('update_status', 'transaction'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const txn = await transactionService.updateStatus(req.params.id, req.user!.id, req.user!.role, req.body.status, req.body);
      res.status(200).json({ success: true, data: txn });
    } catch (err) { next(err); }
  }
);

router.post('/:id/approve', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const txn = await transactionService.approve(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: txn });
  } catch (err) { next(err); }
});

router.post('/:id/cancel', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const txn = await transactionService.cancel(req.params.id, req.user!.id, req.user!.role, req.body.reason);
    res.status(200).json({ success: true, data: txn });
  } catch (err) { next(err); }
});

router.get('/:id/messages', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const msgs = await transactionService.getMessages(req.params.id, req.user!.id, req.user!.role);
    res.status(200).json({ success: true, data: msgs });
  } catch (err) { next(err); }
});

router.post('/:id/messages', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const msg = await transactionService.sendMessage(req.params.id, req.user!.id, req.user!.role, req.body.content);
    res.status(201).json({ success: true, data: msg });
  } catch (err) { next(err); }
});

export default router;
