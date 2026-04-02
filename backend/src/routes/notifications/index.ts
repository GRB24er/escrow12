import { Router, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/auth';
import { AuthRequest } from '../../types';
import * as notificationService from '../../services/notificationService';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.getByUser(
      req.user!.id,
      parseInt(req.query.page as string) || 1,
      parseInt(req.query.limit as string) || 20
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.put('/read-all', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.markAllAsRead(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.put('/:id/read', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.markAsRead(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

router.get('/unread-count', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.getUnreadCount(req.user!.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
});

export default router;
