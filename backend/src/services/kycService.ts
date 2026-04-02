import { KycVerification } from '../models/KycVerification';
import { User } from '../models/User';
import { logger } from '../utils/logger';
import { encrypt, hashSensitiveData } from '../utils/encryption';
import { BadRequestError, NotFoundError, ConflictError } from '../utils/errors';

export async function submit(userId: string, data: {
  documentType: string; documentNumber: string; dateOfBirth: string;
  address: { street: string; city: string; state: string; postalCode: string; country: string };
  ssn?: string;
}) {
  const existing = await KycVerification.findOne({
    user_id: userId, status: { $in: ['pending', 'verified'] },
  });
  if (existing?.status === 'verified') throw new ConflictError('KYC already verified');
  if (existing?.status === 'pending') throw new ConflictError('KYC verification already pending');

  const encryptedDocNumber = encrypt(data.documentNumber);
  const ssnHash = data.ssn ? hashSensitiveData(data.ssn) : undefined;

  const kyc = await KycVerification.create({
    user_id: userId,
    status: 'pending',
    document_type: data.documentType,
    document_number_encrypted: encryptedDocNumber,
    date_of_birth: new Date(data.dateOfBirth),
    address_street: data.address.street,
    address_city: data.address.city,
    address_state: data.address.state,
    address_postal_code: data.address.postalCode,
    address_country: data.address.country,
    ssn_hash: ssnHash,
  });

  logger.info('KYC submitted', { userId, documentType: data.documentType });
  return { id: kyc._id, user_id: kyc.user_id, status: kyc.status, document_type: kyc.document_type, created_at: kyc.created_at };
}

export async function getStatus(userId: string) {
  const kyc = await KycVerification.findOne({ user_id: userId })
    .sort({ created_at: -1 })
    .select('status document_type rejection_reason verified_at expires_at created_at updated_at');
  if (!kyc) return { status: 'not_started' };
  return kyc;
}

export async function verify(kycId: string, adminId: string) {
  const kyc = await KycVerification.findOneAndUpdate(
    { _id: kycId, status: 'pending' },
    { status: 'verified', verified_at: new Date(), expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
    { new: true }
  );
  if (!kyc) throw new NotFoundError('KYC submission not found or not pending');
  logger.info('KYC verified', { kycId, adminId, userId: kyc.user_id });
  return kyc;
}

export async function reject(kycId: string, adminId: string, reason: string) {
  const kyc = await KycVerification.findOneAndUpdate(
    { _id: kycId, status: 'pending' },
    { status: 'rejected', rejection_reason: reason },
    { new: true }
  );
  if (!kyc) throw new NotFoundError('KYC submission not found or not pending');
  logger.info('KYC rejected', { kycId, adminId, reason });
  return kyc;
}

export async function getAll(filters: { status?: string; page?: number; limit?: number }) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;

  const [total, data] = await Promise.all([
    KycVerification.countDocuments(query),
    KycVerification.find(query)
      .populate('user_id', 'email first_name last_name')
      .sort({ created_at: -1 })
      .skip(skip).limit(limit).lean(),
  ]);

  const mapped = data.map((k: any) => ({
    id: k._id,
    user_id: k.user_id?._id?.toString(),
    status: k.status,
    document_type: k.document_type,
    rejection_reason: k.rejection_reason,
    verified_at: k.verified_at,
    created_at: k.created_at,
    email: k.user_id?.email,
    first_name: k.user_id?.first_name,
    last_name: k.user_id?.last_name,
  }));

  return { data: mapped, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
