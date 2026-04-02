import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  company?: string;
  role: 'buyer' | 'seller' | 'admin' | 'arbiter';
  is_verified: boolean;
  is_active: boolean;
  is_locked: boolean;
  failed_login_attempts: number;
  locked_until?: Date;
  email_verification_token?: string;
  email_verification_expires?: Date;
  password_reset_token?: string;
  password_reset_expires?: Date;
  last_login?: Date;
  last_password_change: Date;
  two_factor_enabled: boolean;
  two_factor_secret?: string;
  avatar_url?: string;
  created_at: Date;
  updated_at: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password_hash: { type: String, required: true },
    first_name: { type: String, required: true, trim: true },
    last_name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    company: { type: String, trim: true },
    role: { type: String, enum: ['buyer', 'seller', 'admin', 'arbiter'], default: 'buyer', index: true },
    is_verified: { type: Boolean, default: false },
    is_active: { type: Boolean, default: true },
    is_locked: { type: Boolean, default: false },
    failed_login_attempts: { type: Number, default: 0 },
    locked_until: { type: Date },
    email_verification_token: { type: String },
    email_verification_expires: { type: Date },
    password_reset_token: { type: String },
    password_reset_expires: { type: Date },
    last_login: { type: Date },
    last_password_change: { type: Date, default: Date.now },
    two_factor_enabled: { type: Boolean, default: false },
    two_factor_secret: { type: String },
    avatar_url: { type: String },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

userSchema.index({ email_verification_token: 1 }, { sparse: true });
userSchema.index({ password_reset_token: 1 }, { sparse: true });

export const User = mongoose.model<IUser>('User', userSchema);
