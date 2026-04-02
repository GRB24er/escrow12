import { Request } from 'express';

export enum UserRole {
  BUYER = 'buyer',
  SELLER = 'seller',
  ADMIN = 'admin',
  ARBITER = 'arbiter',
}

export enum TransactionStatus {
  DRAFT = 'draft',
  AWAITING_FUNDING = 'awaiting_funding',
  FUNDED = 'funded',
  GOODS_SHIPPED = 'goods_shipped',
  GOODS_RECEIVED = 'goods_received',
  INSPECTION_PERIOD = 'inspection_period',
  APPROVED = 'approved',
  RELEASING = 'releasing',
  COMPLETED = 'completed',
  DISPUTED = 'disputed',
  REFUNDED = 'refunded',
  CANCELLED = 'cancelled',
}

export enum DisputeStatus {
  OPENED = 'opened',
  UNDER_REVIEW = 'under_review',
  EVIDENCE_REQUESTED = 'evidence_requested',
  MEDIATION = 'mediation',
  RESOLVED_BUYER = 'resolved_buyer',
  RESOLVED_SELLER = 'resolved_seller',
  RESOLVED_SPLIT = 'resolved_split',
  ESCALATED = 'escalated',
  CLOSED = 'closed',
}

export enum KycStatus {
  NOT_STARTED = 'not_started',
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export enum NotificationType {
  TRANSACTION_CREATED = 'transaction_created',
  TRANSACTION_FUNDED = 'transaction_funded',
  GOODS_SHIPPED = 'goods_shipped',
  GOODS_RECEIVED = 'goods_received',
  INSPECTION_STARTED = 'inspection_started',
  TRANSACTION_APPROVED = 'transaction_approved',
  FUNDS_RELEASED = 'funds_released',
  TRANSACTION_COMPLETED = 'transaction_completed',
  DISPUTE_OPENED = 'dispute_opened',
  DISPUTE_UPDATED = 'dispute_updated',
  DISPUTE_RESOLVED = 'dispute_resolved',
  KYC_REQUIRED = 'kyc_required',
  KYC_APPROVED = 'kyc_approved',
  KYC_REJECTED = 'kyc_rejected',
  PAYMENT_RECEIVED = 'payment_received',
  REFUND_ISSUED = 'refund_issued',
  MESSAGE_RECEIVED = 'message_received',
}

export enum TransactionType {
  GENERAL = 'general',
  REAL_ESTATE = 'real_estate',
  VEHICLE = 'vehicle',
  DOMAIN_NAME = 'domain_name',
  FREELANCE = 'freelance',
  MERCHANDISE = 'merchandise',
  SERVICES = 'services',
  MILESTONE = 'milestone',
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  kycStatus: KycStatus;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Milestone {
  id: string;
  transactionId: string;
  title: string;
  description: string;
  amount: string;
  dueDate?: Date;
  status: 'pending' | 'funded' | 'completed' | 'disputed' | 'refunded';
  order: number;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}
