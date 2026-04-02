import { Router, Response, NextFunction } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { auditLog } from '../../middleware/auditLog';
import { createDisputeSchema, disputeResponseSchema, resolveDisputeSchema } from '../../validators';
import { AuthRequest, UserRole } from '../../types';
import * as disputeService from '../../services/disputeService';

const router = Router();
router.use(authenticate);

router.post('/', validate(createDisputeSchema), auditLog('create_dispute', 'dispute'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const dispute = await disputeService.open(req.user!.id, req.body);
      res.status(201).json({ success: true, data: dispute });
    } catch (err) { next(err); }
  }
);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await disputeService.list(req.user!.id, req.user!.role, req.query as any);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const dispute = await disputeService.getById(req.params.id, req.user!.id, req.user!.role);
    res.status(200).json({ success: true, data: dispute });
  } catch (err) { next(err); }
});

router.post('/:id/messages', validate(disputeResponseSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const msg = await disputeService.addMessage(req.params.id, req.user!.id, req.user!.role, req.body.message);
    res.status(201).json({ success: true, data: msg });
  } catch (err) { next(err); }
});

router.get('/:id/messages', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const msgs = await disputeService.getMessages(req.params.id, req.user!.id, req.user!.role);
    res.status(200).json({ success: true, data: msgs });
  } catch (err) { next(err); }
});

router.put('/:id/assign', authorize(UserRole.ADMIN), auditLog('assign_arbiter', 'dispute'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const dispute = await disputeService.assignArbiter(req.params.id, req.body.arbiterId);
      res.status(200).json({ success: true, data: dispute });
    } catch (err) { next(err); }
  }
);

router.put('/:id/resolve', authorize(UserRole.ADMIN, UserRole.ARBITER), validate(resolveDisputeSchema),
  auditLog('resolve_dispute', 'dispute'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const dispute = await disputeService.resolve(req.params.id, req.user!.id, req.body);
      res.status(200).json({ success: true, data: dispute });
    } catch (err) { next(err); }
  }
);

router.put('/:id/escalate', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const dispute = await disputeService.escalate(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: dispute });
  } catch (err) { next(err); }
});

export default router;
