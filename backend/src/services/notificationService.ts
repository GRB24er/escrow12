import { Notification } from '../models/Notification';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export async function create(userId: string, type: string, title: string, message: string, data?: Record<string, unknown>) {
  return Notification.create({ user_id: userId, type, title, message, data: data || {} });
}

export async function getByUser(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, data] = await Promise.all([
    Notification.countDocuments({ user_id: userId }),
    Notification.find({ user_id: userId }).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
  ]);
  return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function markAsRead(id: string, userId: string) {
  const notif = await Notification.findOneAndUpdate(
    { _id: id, user_id: userId },
    { is_read: true, read_at: new Date() },
    { new: true }
  );
  if (!notif) throw new NotFoundError('Notification not found');
  return notif;
}

export async function markAllAsRead(userId: string) {
  await Notification.updateMany({ user_id: userId, is_read: false }, { is_read: true, read_at: new Date() });
  return { message: 'All notifications marked as read' };
}

export async function getUnreadCount(userId: string) {
  const count = await Notification.countDocuments({ user_id: userId, is_read: false });
  return { count };
}

export async function notify(userId: string, type: string, title: string, message: string, data?: Record<string, unknown>) {
  const notification = await create(userId, type, title, message, data);
  logger.debug('Notification created', { userId, type, title });
  return notification;
}
