import { User } from '../models/User';
import { Transaction } from '../models/Transaction';
import { Dispute } from '../models/Dispute';
import { PaymentLedger } from '../models/PaymentLedger';
import { AuditLog } from '../models/AuditLog';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export async function getDashboardStats() {
  const [users, txns, disputes, revenue] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Transaction.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$amount' } } },
    ]),
    Dispute.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    PaymentLedger.aggregate([
      { $match: { type: 'fee', status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  return {
    users: users.map((u) => ({ role: u._id, count: String(u.count) })),
    transactions: txns.map((t) => ({ status: t._id, count: String(t.count), total: String(t.total) })),
    disputes: disputes.map((d) => ({ status: d._id, count: String(d.count) })),
    totalRevenue: String(revenue[0]?.total || 0),
  };
}

export async function listUsers(filters: { role?: string; search?: string; page?: number; limit?: number }) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};
  if (filters.role) query.role = filters.role;
  if (filters.search) {
    query.$or = [
      { email: { $regex: filters.search, $options: 'i' } },
      { first_name: { $regex: filters.search, $options: 'i' } },
      { last_name: { $regex: filters.search, $options: 'i' } },
    ];
  }

  const [total, data] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .select('email first_name last_name role is_verified is_active is_locked created_at last_login')
      .sort({ created_at: -1 })
      .skip(skip).limit(limit).lean(),
  ]);

  return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function lockUser(userId: string) {
  const user = await User.findByIdAndUpdate(
    userId,
    { is_locked: true, is_active: false },
    { new: true }
  ).select('email');
  if (!user) throw new NotFoundError('User not found');
  logger.info('User locked', { userId });
  return user;
}

export async function unlockUser(userId: string) {
  const user = await User.findByIdAndUpdate(
    userId,
    { is_locked: false, is_active: true, failed_login_attempts: 0, locked_until: null },
    { new: true }
  ).select('email');
  if (!user) throw new NotFoundError('User not found');
  logger.info('User unlocked', { userId });
  return user;
}

export async function getAuditLogs(filters: { userId?: string; action?: string; page?: number; limit?: number }) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 50, 200);
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};
  if (filters.userId) query.user_id = filters.userId;
  if (filters.action) query.action = { $regex: filters.action, $options: 'i' };

  const [total, data] = await Promise.all([
    AuditLog.countDocuments(query),
    AuditLog.find(query)
      .populate('user_id', 'email')
      .sort({ created_at: -1 })
      .skip(skip).limit(limit).lean(),
  ]);

  const mapped = data.map((a: any) => ({
    ...a,
    user_email: a.user_id?.email,
    user_id: a.user_id?._id?.toString(),
  }));

  return { data: mapped, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getRevenue(period: string = 'month') {
  const daysBack = period === 'year' ? 365 : period === 'week' ? 7 : 30;
  const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

  const result = await PaymentLedger.aggregate([
    { $match: { status: 'completed', created_at: { $gte: startDate } } },
    {
      $group: {
        _id: { $dateToString: { format: period === 'year' ? '%Y-%m' : '%Y-%m-%d', date: '$created_at' } },
        fees: { $sum: { $cond: [{ $eq: ['$type', 'fee'] }, '$amount', 0] } },
        volume: { $sum: { $cond: [{ $eq: ['$type', 'escrow_funding'] }, '$amount', 0] } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { date: '$_id', fees: 1, volume: 1, count: 1, _id: 0 } },
  ]);

  return result;
}
