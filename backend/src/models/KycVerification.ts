import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IKycVerification extends Document {
  user_id: Types.ObjectId;
  status: 'not_started' | 'pending' | 'verified' | 'rejected' | 'expired';
  document_type?: string;
  document_number_encrypted?: string;
  document_front_url?: string;
  document_back_url?: string;
  selfie_url?: string;
  date_of_birth?: Date;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_postal_code?: string;
  address_country?: string;
  ssn_hash?: string;
  verification_provider?: string;
  provider_reference_id?: string;
  rejection_reason?: string;
  verified_at?: Date;
  expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const kycVerificationSchema = new Schema<IKycVerification>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['not_started', 'pending', 'verified', 'rejected', 'expired'], default: 'not_started' },
    document_type: { type: String, enum: ['passport', 'drivers_license', 'national_id'] },
    document_number_encrypted: { type: String },
    document_front_url: { type: String },
    document_back_url: { type: String },
    selfie_url: { type: String },
    date_of_birth: { type: Date },
    address_street: { type: String },
    address_city: { type: String },
    address_state: { type: String },
    address_postal_code: { type: String },
    address_country: { type: String },
    ssn_hash: { type: String },
    verification_provider: { type: String },
    provider_reference_id: { type: String },
    rejection_reason: { type: String },
    verified_at: { type: Date },
    expires_at: { type: Date },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

export const KycVerification = mongoose.model<IKycVerification>('KycVerification', kycVerificationSchema);
