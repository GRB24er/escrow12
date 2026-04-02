import { Router, Response, NextFunction } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { auditLog } from '../../middleware/auditLog';
import { paginationSchema } from '../../validators';
import { AuthRequest, UserRole } from '../../types';
import * as adminService from '../../services/adminService';
import * as transactionService from '../../services/transactionService';
import * as disputeService from '../../services/disputeService';

const router = Router();

router.use(authenticate);
router.use(authorize(UserRole.ADMIN));

router.get('/dashboard', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({ success: true, data: stats });
  } catch (err) { next(err); }
});

router.get('/users', validate(paginationSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const users = await adminService.listUsers(req.query as any);
    res.status(200).json({ success: true, data: users });
  } catch (err) { next(err); }
});

router.put('/users/:id/lock', auditLog('lock_user', 'user'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await adminService.lockUser(req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.put('/users/:id/unlock', auditLog('unlock_user', 'user'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await adminService.unlockUser(req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/transactions', validate(paginationSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await transactionService.list(req.user!.id, 'admin', req.query as any);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/audit-logs', validate(paginationSchema, 'query'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const logs = await adminService.getAuditLogs(req.query as any);
    res.status(200).json({ success: true, data: logs });
  } catch (err) { next(err); }
});

router.get('/disputes', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const disputes = await disputeService.list(req.user!.id, 'admin', req.query as any);
    res.status(200).json({ success: true, data: disputes });
  } catch (err) { next(err); }
});

router.get('/revenue', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const revenue = await adminService.getRevenue((req.query.period as string) || 'month');
    res.status(200).json({ success: true, data: revenue });
  } catch (err) { next(err); }
});

export default router;
