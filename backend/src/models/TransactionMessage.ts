import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITransactionMessage extends Document {
  transaction_id: Types.ObjectId;
  user_id: Types.ObjectId;
  content: string;
  is_system: boolean;
  attachment_url?: string;
  read_at?: Date;
  created_at: Date;
}

const transactionMessageSchema = new Schema<ITransactionMessage>(
  {
    transaction_id: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true, index: true },
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    is_system: { type: Boolean, default: false },
    attachment_url: { type: String },
    read_at: { type: Date },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const TransactionMessage = mongoose.model<ITransactionMessage>('TransactionMessage', transactionMessageSchema);
