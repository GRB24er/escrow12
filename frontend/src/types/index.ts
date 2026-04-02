export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'buyer' | 'seller' | 'admin' | 'arbiter';
  phone?: string;
  company?: string;
  is_verified: boolean;
  avatar_url?: string;
  kyc_status: string;
  created_at: string;
  last_login?: string;
}

export interface Transaction {
  id: string;
  transaction_number: string;
  title: string;
  description: string;
  type: string;
  status: string;
  buyer_id: string;
  seller_id: string;
  buyer_email?: string;
  seller_email?: string;
  buyer_first_name?: string;
  seller_first_name?: string;
  amount: string;
  currency: string;
  escrow_fee: string;
  inspection_period_days: number;
  shipping_required: boolean;
  tracking_number?: string;
  terms?: string;
  milestones?: Milestone[];
  funded_at?: string;
  shipped_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  amount: string;
  status: string;
  due_date?: string;
  sort_order: number;
}

export interface Dispute {
  id: string;
  dispute_number: string;
  transaction_id: string;
  transaction_title?: string;
  transaction_amount?: string;
  opened_by: string;
  opened_by_email?: string;
  opened_by_name?: string;
  status: string;
  category: string;
  reason: string;
  desired_resolution: string;
  resolution_notes?: string;
  buyer_refund_amount?: string;
  seller_amount?: string;
  created_at: string;
  resolved_at?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  data?: Record<string, unknown>;
  created_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  user_role: string;
  content?: string;
  message?: string;
  is_system?: boolean;
  is_internal?: boolean;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface DashboardStats {
  transactions: Array<{ status: string; count: string }>;
  disputes: Array<{ status: string; count: string }>;
  totalVolume: string;
}
