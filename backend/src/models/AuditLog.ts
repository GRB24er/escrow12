import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  user_id?: Types.ObjectId;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, required: true },
    resource_type: { type: String, required: true },
    resource_id: { type: String },
    details: { type: Schema.Types.Mixed, default: {} },
    ip_address: { type: String },
    user_agent: { type: String },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

auditLogSchema.index({ user_id: 1 });
auditLogSchema.index({ resource_type: 1, resource_id: 1 });
auditLogSchema.index({ created_at: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
