import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotification extends Document {
  user_id: Types.ObjectId;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  read_at?: Date;
  created_at: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed, default: {} },
    is_read: { type: Boolean, default: false },
    read_at: { type: Date },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

notificationSchema.index({ user_id: 1, is_read: 1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
