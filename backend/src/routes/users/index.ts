import { Router, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { changePasswordSchema } from '../../validators';
import { AuthRequest } from '../../types';
import * as authService from '../../services/authService';

const router = Router();
router.use(authenticate);

router.get('/me', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await authService.getProfile(req.user!.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) { next(err); }
});

router.put('/me', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await authService.updateProfile(req.user!.id, req.body);
    res.status(200).json({ success: true, data: user });
  } catch (err) { next(err); }
});

router.put('/me/password', validate(changePasswordSchema), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
    res.status(200).json({ success: true, data: { message: 'Password changed successfully' } });
  } catch (err) { next(err); }
});

router.get('/me/dashboard', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await authService.getDashboardStats(req.user!.id, req.user!.role);
    res.status(200).json({ success: true, data: stats });
  } catch (err) { next(err); }
});

export default router;
