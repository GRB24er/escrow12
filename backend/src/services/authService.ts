import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { KycVerification } from '../models/KycVerification';
import { redis } from '../config/redis';
import { logger } from '../utils/logger';
import { generateSecureToken } from '../utils/encryption';
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
  ConflictError,
} from '../utils/errors';
import { AuthUser, KycStatus } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'change-me-refresh';
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 30;

interface TokenPair { accessToken: string; refreshToken: string; }

function generateTokenPayload(user: { _id: any; email: string; role: string; is_verified: boolean }): AuthUser {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role as any,
    isVerified: user.is_verified,
    kycStatus: KycStatus.NOT_STARTED,
  };
}

function signAccessToken(payload: AuthUser): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

function signRefreshToken(userId: string, tokenId: string): string {
  return jwt.sign({ userId, tokenId }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });
}

async function createTokenPair(user: { _id: any; email: string; role: string; is_verified: boolean }): Promise<TokenPair> {
  const payload = generateTokenPayload(user);
  const tokenId = crypto.randomUUID();
  const accessToken = signAccessToken(payload);
  const refreshTokenStr = signRefreshToken(user._id.toString(), tokenId);

  const hashedToken = crypto.createHash('sha256').update(tokenId).digest('hex');
  await RefreshToken.create({
    user_id: user._id,
    token_hash: hashedToken,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken: refreshTokenStr };
}

async function incrementFailedAttempts(email: string): Promise<void> {
  const attemptsKey = `auth:attempts:${email}`;
  const lockKey = `auth:lock:${email}`;
  const attempts = await redis.incr(attemptsKey);
  if (attempts === 1) await redis.expire(attemptsKey, LOCK_DURATION_MINUTES * 60);
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    const lockExpiry = Date.now() + LOCK_DURATION_MINUTES * 60 * 1000;
    await redis.set(lockKey, lockExpiry.toString(), 'EX', LOCK_DURATION_MINUTES * 60);
    await redis.del(attemptsKey);
    await User.updateOne({ email }, { is_locked: true, locked_until: new Date(lockExpiry), failed_login_attempts: MAX_FAILED_ATTEMPTS });
    logger.warn('Account locked due to failed attempts', { email });
  }
}

export async function register(data: {
  email: string; password: string; firstName: string; lastName: string;
  role?: string; phone?: string; company?: string;
}): Promise<{ user: AuthUser; tokens: TokenPair }> {
  const existing = await User.findOne({ email: data.email.toLowerCase() });
  if (existing) throw new ConflictError('An account with this email already exists');

  const hashedPassword = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const verificationToken = generateSecureToken();

  const user = await User.create({
    email: data.email.toLowerCase(),
    password_hash: hashedPassword,
    first_name: data.firstName,
    last_name: data.lastName,
    role: data.role === 'seller' ? 'seller' : 'buyer',
    phone: data.phone || undefined,
    company: data.company || undefined,
    email_verification_token: verificationToken,
    email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const tokens = await createTokenPair(user);
  logger.info('User registered', { userId: user._id, email: user.email });
  return { user: generateTokenPayload(user), tokens };
}

export async function login(data: { email: string; password: string }): Promise<{ user: AuthUser; tokens: TokenPair }> {
  const normalizedEmail = data.email.toLowerCase();

  const lockKey = `auth:lock:${normalizedEmail}`;
  const lockValue = await redis.get(lockKey);
  if (lockValue) {
    const remaining = Math.ceil((parseInt(lockValue, 10) - Date.now()) / 60000);
    throw new UnauthorizedError(`Account locked. Try again in ${remaining} minutes.`);
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    await incrementFailedAttempts(normalizedEmail);
    throw new UnauthorizedError('Invalid email or password');
  }
  if (!user.is_active) throw new UnauthorizedError('Account has been deactivated');
  if (user.is_locked && user.locked_until && user.locked_until > new Date()) {
    throw new UnauthorizedError('Account is locked. Please try again later.');
  }

  const isValid = await bcrypt.compare(data.password, user.password_hash);
  if (!isValid) {
    await incrementFailedAttempts(normalizedEmail);
    throw new UnauthorizedError('Invalid email or password');
  }

  await redis.del(`auth:attempts:${normalizedEmail}`);
  await User.updateOne({ _id: user._id }, {
    last_login: new Date(), failed_login_attempts: 0, is_locked: false, locked_until: null,
  });

  const tokens = await createTokenPair(user);
  logger.info('User logged in', { userId: user._id });
  return { user: generateTokenPayload(user), tokens };
}

export async function refreshToken(token: string): Promise<TokenPair> {
  let decoded: { userId: string; tokenId: string };
  try {
    decoded = jwt.verify(token, JWT_REFRESH_SECRET) as { userId: string; tokenId: string };
  } catch { throw new UnauthorizedError('Invalid or expired refresh token'); }

  const hashedToken = crypto.createHash('sha256').update(decoded.tokenId).digest('hex');
  const stored = await RefreshToken.findOne({
    token_hash: hashedToken, user_id: decoded.userId, expires_at: { $gt: new Date() }, revoked: false,
  });
  if (!stored) throw new UnauthorizedError('Refresh token revoked or expired');

  stored.revoked = true;
  stored.revoked_at = new Date();
  await stored.save();

  const user = await User.findOne({ _id: decoded.userId, is_active: true });
  if (!user) throw new UnauthorizedError('User not found');
  return createTokenPair(user);
}

export async function logout(accessToken: string, userId: string): Promise<void> {
  try {
    const decoded = jwt.decode(accessToken) as { exp?: number } | null;
    if (decoded?.exp) {
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) await redis.set(`blacklist:${accessToken}`, '1', 'EX', ttl);
    }
  } catch { /* ignore */ }
  await RefreshToken.updateMany({ user_id: userId, revoked: false }, { revoked: true, revoked_at: new Date() });
  logger.info('User logged out', { userId });
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  const user = await User.findOneAndUpdate(
    { email_verification_token: token, email_verification_expires: { $gt: new Date() }, is_verified: false },
    { is_verified: true, email_verification_token: null, email_verification_expires: null },
    { new: true }
  );
  if (!user) throw new BadRequestError('Invalid or expired verification token');
  logger.info('Email verified', { userId: user._id });
  return { message: 'Email verified successfully' };
}

export async function forgotPassword(email: string): Promise<void> {
  const user = await User.findOne({ email: email.toLowerCase(), is_active: true });
  if (!user) return; // Prevent email enumeration
  const resetToken = generateSecureToken();
  user.password_reset_token = resetToken;
  user.password_reset_expires = new Date(Date.now() + 3600000);
  await user.save();
  logger.info('Password reset token generated', { userId: user._id });
}

export async function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  const user = await User.findOne({ password_reset_token: token, password_reset_expires: { $gt: new Date() } });
  if (!user) throw new BadRequestError('Invalid or expired reset token');

  user.password_hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.password_reset_token = undefined;
  user.password_reset_expires = undefined;
  user.last_password_change = new Date();
  await user.save();

  await RefreshToken.updateMany({ user_id: user._id }, { revoked: true });
  return { message: 'Password reset successfully' };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  const isValid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isValid) throw new UnauthorizedError('Current password is incorrect');

  user.password_hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.last_password_change = new Date();
  await user.save();

  await RefreshToken.updateMany({ user_id: userId }, { revoked: true });
}

export async function getProfile(userId: string) {
  const user = await User.findById(userId).select('-password_hash -email_verification_token -password_reset_token -two_factor_secret');
  if (!user) throw new NotFoundError('User not found');

  const kyc = await KycVerification.findOne({ user_id: userId }).sort({ created_at: -1 });
  return { ...user.toObject(), kyc_status: kyc?.status || 'not_started' };
}

export async function updateProfile(userId: string, data: { firstName?: string; lastName?: string; phone?: string; company?: string }) {
  const update: Record<string, unknown> = {};
  if (data.firstName) update.first_name = data.firstName;
  if (data.lastName) update.last_name = data.lastName;
  if (data.phone !== undefined) update.phone = data.phone || null;
  if (data.company !== undefined) update.company = data.company || null;

  if (Object.keys(update).length === 0) throw new BadRequestError('No fields to update');

  const user = await User.findByIdAndUpdate(userId, update, { new: true })
    .select('email first_name last_name phone company role');
  if (!user) throw new NotFoundError('User not found');
  return user;
}

export async function getDashboardStats(userId: string, role: string) {
  const isAdmin = role === 'admin';
  const userFilter = isAdmin ? {} : { $or: [{ buyer_id: userId }, { seller_id: userId }] };
  const disputeFilter = isAdmin ? {} : { opened_by: userId };

  const [txns, disputes, volumeResult] = await Promise.all([
    require('../models/Transaction').Transaction.aggregate([
      { $match: userFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    require('../models/Dispute').Dispute.aggregate([
      { $match: disputeFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    require('../models/Transaction').Transaction.aggregate([
      { $match: { ...userFilter, status: { $nin: ['draft', 'cancelled'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  return {
    transactions: txns.map((t: any) => ({ status: t._id, count: String(t.count) })),
    disputes: disputes.map((d: any) => ({ status: d._id, count: String(d.count) })),
    totalVolume: String(volumeResult[0]?.total || 0),
  };
}
