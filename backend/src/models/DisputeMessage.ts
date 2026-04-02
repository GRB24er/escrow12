import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IDisputeMessage extends Document {
  dispute_id: Types.ObjectId;
  user_id: Types.ObjectId;
  message: string;
  is_internal: boolean;
  attachment_url?: string;
  attachment_type?: string;
  created_at: Date;
}

const disputeMessageSchema = new Schema<IDisputeMessage>(
  {
    dispute_id: { type: Schema.Types.ObjectId, ref: 'Dispute', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true },
    is_internal: { type: Boolean, default: false },
    attachment_url: { type: String },
    attachment_type: { type: String },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const DisputeMessage = mongoose.model<IDisputeMessage>('DisputeMessage', disputeMessageSchema);
