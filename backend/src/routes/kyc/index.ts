import { Router, Response, NextFunction } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { auditLog } from '../../middleware/auditLog';
import { kycSubmitSchema } from '../../validators';
import { AuthRequest, UserRole } from '../../types';
import * as kycService from '../../services/kycService';

const router = Router();
router.use(authenticate);

router.post('/submit', validate(kycSubmitSchema), auditLog('submit_kyc', 'kyc'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await kycService.submit(req.user!.id, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

router.get('/status', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const status = await kycService.getStatus(req.user!.id);
    res.status(200).json({ success: true, data: status });
  } catch (err) { next(err); }
});

router.put('/:id/verify', authorize(UserRole.ADMIN), auditLog('verify_kyc', 'kyc'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await kycService.verify(req.params.id, req.user!.id);
      res.status(200).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

router.put('/:id/reject', authorize(UserRole.ADMIN), auditLog('reject_kyc', 'kyc'),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await kycService.reject(req.params.id, req.user!.id, req.body.reason);
      res.status(200).json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

router.get('/all', authorize(UserRole.ADMIN), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await kycService.getAll(req.query as any);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

export default router;
