import { Transaction } from '../models/Transaction';
import { TransactionMessage } from '../models/TransactionMessage';
import { User } from '../models/User';
import { logger } from '../utils/logger';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/errors';

function generateTxnNumber(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TXN-${date}-${rand}`;
}

const FEE_RATE = 0.035;

const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ['awaiting_funding', 'cancelled'],
  awaiting_funding: ['funded', 'cancelled'],
  funded: ['goods_shipped', 'inspection_period', 'disputed', 'cancelled'],
  goods_shipped: ['goods_received', 'disputed'],
  goods_received: ['inspection_period', 'disputed'],
  inspection_period: ['approved', 'disputed'],
  approved: ['releasing'],
  releasing: ['completed'],
  completed: [],
  disputed: ['funded', 'refunded', 'completed'],
  refunded: [],
  cancelled: [],
};

export async function create(userId: string, data: {
  title: string; description: string; amount: number; currency?: string;
  type: string; buyerEmail?: string; sellerEmail?: string;
  inspectionPeriodDays?: number; shippingRequired?: boolean; terms?: string;
  milestones?: Array<{ title: string; description?: string; amount: number; dueDate?: string; order: number }>;
}) {
  const txnNumber = generateTxnNumber();
  const escrowFee = parseFloat((data.amount * FEE_RATE).toFixed(2));

  let buyerId = userId;
  let sellerId: string | undefined;

  if (data.sellerEmail) {
    const seller = await User.findOne({ email: data.sellerEmail.toLowerCase() });
    if (seller) sellerId = seller._id.toString();
  }
  if (data.buyerEmail) {
    const buyer = await User.findOne({ email: data.buyerEmail.toLowerCase() });
    if (buyer) {
      buyerId = buyer._id.toString();
      if (!sellerId) sellerId = userId;
    }
  }

  const milestones = data.milestones?.map((m) => ({
    title: m.title,
    description: m.description,
    amount: m.amount,
    due_date: m.dueDate ? new Date(m.dueDate) : undefined,
    sort_order: m.order,
  })) || [];

  const txn = await Transaction.create({
    transaction_number: txnNumber,
    title: data.title,
    description: data.description,
    type: data.type,
    status: 'draft',
    buyer_id: buyerId,
    seller_id: sellerId,
    amount: data.amount,
    currency: data.currency || 'USD',
    escrow_fee: escrowFee,
    inspection_period_days: data.inspectionPeriodDays || 3,
    shipping_required: data.shippingRequired || false,
    terms: data.terms,
    milestones,
  });

  await TransactionMessage.create({
    transaction_id: txn._id,
    user_id: userId,
    content: `Transaction ${txnNumber} created.`,
    is_system: true,
  });

  logger.info('Transaction created', { id: txn._id, number: txnNumber });
  return txn;
}

export async function getById(id: string, userId: string, role: string) {
  const txn = await Transaction.findById(id)
    .populate('buyer_id', 'email first_name last_name')
    .populate('seller_id', 'email first_name last_name');

  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = (txn.buyer_id as any)?._id?.toString();
  const sellerId = (txn.seller_id as any)?._id?.toString();

  if (role !== 'admin' && role !== 'arbiter' && buyerId !== userId && sellerId !== userId) {
    throw new ForbiddenError('Access denied');
  }

  const result = txn.toObject();
  const buyer = txn.buyer_id as any;
  const seller = txn.seller_id as any;

  return {
    ...result,
    buyer_id: buyerId,
    seller_id: sellerId,
    buyer_email: buyer?.email,
    buyer_first_name: buyer?.first_name,
    buyer_last_name: buyer?.last_name,
    seller_email: seller?.email,
    seller_first_name: seller?.first_name,
    seller_last_name: seller?.last_name,
  };
}

export async function list(userId: string, role: string, filters: {
  status?: string; type?: string; search?: string;
  page?: number; limit?: number; sortBy?: string; sortOrder?: string;
}) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const skip = (page - 1) * limit;
  const sortBy = ['created_at', 'updated_at', 'amount', 'status'].includes(filters.sortBy || '') ? filters.sortBy! : 'created_at';
  const sortOrder = filters.sortOrder === 'asc' ? 1 : -1;

  const query: Record<string, unknown> = {};

  if (role !== 'admin' && role !== 'arbiter') {
    query.$or = [{ buyer_id: userId }, { seller_id: userId }];
  }
  if (filters.status) query.status = filters.status;
  if (filters.type) query.type = filters.type;
  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: 'i' } },
      { transaction_number: { $regex: filters.search, $options: 'i' } },
    ];
  }

  const [total, data] = await Promise.all([
    Transaction.countDocuments(query),
    Transaction.find(query)
      .populate('buyer_id', 'email')
      .populate('seller_id', 'email')
      .sort({ [sortBy]: sortOrder } as any)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const mapped = data.map((t: any) => ({
    ...t,
    id: t._id,
    buyer_email: t.buyer_id?.email,
    seller_email: t.seller_id?.email,
    buyer_id: t.buyer_id?._id?.toString(),
    seller_id: t.seller_id?._id?.toString(),
  }));

  return { data: mapped, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function updateStatus(id: string, userId: string, role: string, newStatus: string, extra?: {
  trackingNumber?: string; notes?: string;
}) {
  const txn = await Transaction.findById(id);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();

  if (role !== 'admin' && role !== 'arbiter' && buyerId !== userId && sellerId !== userId) {
    throw new ForbiddenError('Access denied');
  }

  if (!VALID_TRANSITIONS[txn.status]?.includes(newStatus)) {
    throw new BadRequestError(`Cannot transition from ${txn.status} to ${newStatus}`);
  }

  if (newStatus === 'goods_shipped' && sellerId !== userId && role !== 'admin') {
    throw new ForbiddenError('Only the seller can mark as shipped');
  }
  if (newStatus === 'goods_received' && buyerId !== userId && role !== 'admin') {
    throw new ForbiddenError('Only the buyer can confirm receipt');
  }
  if (newStatus === 'approved' && buyerId !== userId && role !== 'admin') {
    throw new ForbiddenError('Only the buyer can approve');
  }

  txn.status = newStatus;
  if (newStatus === 'goods_shipped') {
    if (extra?.trackingNumber) txn.tracking_number = extra.trackingNumber;
    txn.shipped_at = new Date();
  }
  if (newStatus === 'goods_received') txn.delivered_at = new Date();
  if (newStatus === 'inspection_period') {
    txn.inspection_ends_at = new Date(Date.now() + txn.inspection_period_days * 24 * 60 * 60 * 1000);
  }
  if (newStatus === 'approved') txn.approved_at = new Date();
  if (newStatus === 'funded') txn.funded_at = new Date();
  if (newStatus === 'completed') txn.completed_at = new Date();
  if (newStatus === 'cancelled') {
    txn.cancelled_at = new Date();
    if (extra?.notes) txn.cancellation_reason = extra.notes;
  }

  await txn.save();

  await TransactionMessage.create({
    transaction_id: id,
    user_id: userId,
    content: `Status changed to ${newStatus}${extra?.notes ? ': ' + extra.notes : ''}`,
    is_system: true,
  });

  logger.info('Transaction status updated', { id, from: txn.status, to: newStatus });
  return txn;
}

export async function approve(id: string, userId: string) {
  return updateStatus(id, userId, 'buyer', 'approved');
}

export async function cancel(id: string, userId: string, role: string, reason?: string) {
  const txn = await Transaction.findById(id);
  if (!txn) throw new NotFoundError('Transaction not found');

  if (role !== 'admin' && !['draft', 'awaiting_funding'].includes(txn.status)) {
    throw new BadRequestError('Can only cancel before funding is complete');
  }
  return updateStatus(id, userId, role, 'cancelled', { notes: reason });
}

export async function getMessages(transactionId: string, userId: string, role: string) {
  const txn = await Transaction.findById(transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();
  if (role !== 'admin' && role !== 'arbiter' && buyerId !== userId && sellerId !== userId) {
    throw new ForbiddenError('Access denied');
  }

  const msgs = await TransactionMessage.find({ transaction_id: transactionId })
    .populate('user_id', 'first_name last_name role')
    .sort({ created_at: 1 })
    .lean();

  // Mark unread as read
  await TransactionMessage.updateMany(
    { transaction_id: transactionId, user_id: { $ne: userId }, read_at: null },
    { read_at: new Date() }
  );

  return msgs.map((m: any) => ({
    ...m,
    id: m._id,
    first_name: m.user_id?.first_name,
    last_name: m.user_id?.last_name,
    user_role: m.user_id?.role,
    user_id: m.user_id?._id?.toString(),
  }));
}

export async function sendMessage(transactionId: string, userId: string, role: string, content: string) {
  const txn = await Transaction.findById(transactionId);
  if (!txn) throw new NotFoundError('Transaction not found');

  const buyerId = txn.buyer_id?.toString();
  const sellerId = txn.seller_id?.toString();
  if (role !== 'admin' && role !== 'arbiter' && buyerId !== userId && sellerId !== userId) {
    throw new ForbiddenError('Access denied');
  }

  const msg = await TransactionMessage.create({
    transaction_id: transactionId,
    user_id: userId,
    content,
  });
  return msg;
}
