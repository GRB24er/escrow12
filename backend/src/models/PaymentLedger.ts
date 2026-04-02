import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPaymentLedger extends Document {
  transaction_id: Types.ObjectId;
  milestone_id?: Types.ObjectId;
  type: 'escrow_funding' | 'escrow_release' | 'refund' | 'fee' | 'adjustment';
  amount: number;
  currency: string;
  from_user_id?: Types.ObjectId;
  to_user_id?: Types.ObjectId;
  stripe_payment_id?: string;
  stripe_transfer_id?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'reversed';
  description?: string;
  metadata?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

const paymentLedgerSchema = new Schema<IPaymentLedger>(
  {
    transaction_id: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true, index: true },
    milestone_id: { type: Schema.Types.ObjectId },
    type: { type: String, enum: ['escrow_funding', 'escrow_release', 'refund', 'fee', 'adjustment'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    from_user_id: { type: Schema.Types.ObjectId, ref: 'User' },
    to_user_id: { type: Schema.Types.ObjectId, ref: 'User' },
    stripe_payment_id: { type: String },
    stripe_transfer_id: { type: String },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed', 'reversed'], default: 'pending' },
    description: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export const PaymentLedger = mongoose.model<IPaymentLedger>('PaymentLedger', paymentLedgerSchema);
