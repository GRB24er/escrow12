import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMilestone {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  amount: number;
  status: 'pending' | 'funded' | 'completed' | 'disputed' | 'refunded';
  due_date?: Date;
  completed_at?: Date;
  sort_order: number;
}

export interface ITransaction extends Document {
  transaction_number: string;
  title: string;
  description: string;
  type: 'general' | 'real_estate' | 'vehicle' | 'domain_name' | 'freelance' | 'merchandise' | 'services' | 'milestone';
  status: string;
  buyer_id: Types.ObjectId;
  seller_id?: Types.ObjectId;
  arbiter_id?: Types.ObjectId;
  amount: number;
  currency: string;
  escrow_fee: number;
  fee_paid_by: 'buyer' | 'seller' | 'split';
  inspection_period_days: number;
  inspection_ends_at?: Date;
  shipping_required: boolean;
  tracking_number?: string;
  shipping_carrier?: string;
  terms?: string;
  stripe_payment_intent_id?: string;
  stripe_transfer_id?: string;
  milestones: IMilestone[];
  funded_at?: Date;
  shipped_at?: Date;
  delivered_at?: Date;
  approved_at?: Date;
  completed_at?: Date;
  cancelled_at?: Date;
  cancellation_reason?: string;
  created_at: Date;
  updated_at: Date;
}

const milestoneSchema = new Schema<IMilestone>({
  title: { type: String, required: true },
  description: { type: String },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'funded', 'completed', 'disputed', 'refunded'], default: 'pending' },
  due_date: { type: Date },
  completed_at: { type: Date },
  sort_order: { type: Number, default: 0 },
});

const transactionSchema = new Schema<ITransaction>(
  {
    transaction_number: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: {
      type: String,
      enum: ['general', 'real_estate', 'vehicle', 'domain_name', 'freelance', 'merchandise', 'services', 'milestone'],
      default: 'general',
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'awaiting_funding', 'funded', 'goods_shipped', 'goods_received', 'inspection_period', 'approved', 'releasing', 'completed', 'disputed', 'refunded', 'cancelled'],
      default: 'draft',
      index: true,
    },
    buyer_id: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    seller_id: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    arbiter_id: { type: Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD', enum: ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] },
    escrow_fee: { type: Number, default: 0 },
    fee_paid_by: { type: String, enum: ['buyer', 'seller', 'split'], default: 'buyer' },
    inspection_period_days: { type: Number, default: 3, min: 1, max: 30 },
    inspection_ends_at: { type: Date },
    shipping_required: { type: Boolean, default: false },
    tracking_number: { type: String },
    shipping_carrier: { type: String },
    terms: { type: String },
    stripe_payment_intent_id: { type: String },
    stripe_transfer_id: { type: String },
    milestones: [milestoneSchema],
    funded_at: { type: Date },
    shipped_at: { type: Date },
    delivered_at: { type: Date },
    approved_at: { type: Date },
    completed_at: { type: Date },
    cancelled_at: { type: Date },
    cancellation_reason: { type: String },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

transactionSchema.index({ created_at: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
