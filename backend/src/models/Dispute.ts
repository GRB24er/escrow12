import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IDispute extends Document {
  dispute_number: string;
  transaction_id: Types.ObjectId;
  opened_by: Types.ObjectId;
  assigned_arbiter_id?: Types.ObjectId;
  status: string;
  category: string;
  reason: string;
  desired_resolution: string;
  desired_amount?: number;
  resolution_notes?: string;
  buyer_refund_amount?: number;
  seller_amount?: number;
  resolved_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const disputeSchema = new Schema<IDispute>(
  {
    dispute_number: { type: String, required: true, unique: true, index: true },
    transaction_id: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true, index: true },
    opened_by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assigned_arbiter_id: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['opened', 'under_review', 'evidence_requested', 'mediation', 'resolved_buyer', 'resolved_seller', 'resolved_split', 'escalated', 'closed'],
      default: 'opened',
      index: true,
    },
    category: {
      type: String,
      enum: ['item_not_received', 'item_not_as_described', 'quality_issue', 'late_delivery', 'fraud', 'service_not_completed', 'other'],
      required: true,
    },
    reason: { type: String, required: true },
    desired_resolution: { type: String, enum: ['full_refund', 'partial_refund', 'replacement', 'other'], required: true },
    desired_amount: { type: Number },
    resolution_notes: { type: String },
    buyer_refund_amount: { type: Number },
    seller_amount: { type: Number },
    resolved_at: { type: Date },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export const Dispute = mongoose.model<IDispute>('Dispute', disputeSchema);
