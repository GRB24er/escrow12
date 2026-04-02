import Joi from 'joi';

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,128}$/;

export const registerSchema = Joi.object({
  email: Joi.string().email().required().max(255),
  password: Joi.string().pattern(passwordPattern).required().messages({
    'string.pattern.base': 'Password must contain at least 8 characters, one uppercase, one lowercase, one number, and one special character',
  }),
  firstName: Joi.string().trim().min(1).max(100).required(),
  lastName: Joi.string().trim().min(1).max(100).required(),
  role: Joi.string().valid('buyer', 'seller').required(),
  phone: Joi.string().pattern(/^\+?[\d\s-()]{7,20}$/).optional(),
  company: Joi.string().trim().max(200).optional(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const createTransactionSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().min(10).max(5000).required(),
  amount: Joi.number().positive().precision(2).max(10000000).required(),
  currency: Joi.string().valid('USD', 'EUR', 'GBP', 'CAD', 'AUD').default('USD'),
  type: Joi.string().valid(
    'general', 'real_estate', 'vehicle', 'domain_name',
    'freelance', 'merchandise', 'services', 'milestone'
  ).required(),
  buyerEmail: Joi.string().email().optional(),
  sellerEmail: Joi.string().email().optional(),
  inspectionPeriodDays: Joi.number().integer().min(1).max(30).default(3),
  shippingRequired: Joi.boolean().default(false),
  terms: Joi.string().trim().max(10000).optional(),
  milestones: Joi.array().items(
    Joi.object({
      title: Joi.string().trim().min(1).max(200).required(),
      description: Joi.string().trim().max(2000).optional(),
      amount: Joi.number().positive().precision(2).required(),
      dueDate: Joi.date().iso().optional(),
      order: Joi.number().integer().min(0).required(),
    })
  ).optional(),
});

export const updateTransactionStatusSchema = Joi.object({
  status: Joi.string().valid(
    'awaiting_funding', 'funded', 'goods_shipped', 'goods_received',
    'inspection_period', 'approved', 'releasing', 'completed',
    'disputed', 'refunded', 'cancelled'
  ).required(),
  trackingNumber: Joi.string().trim().max(100).optional(),
  notes: Joi.string().trim().max(2000).optional(),
});

export const createDisputeSchema = Joi.object({
  transactionId: Joi.string().uuid().required(),
  reason: Joi.string().trim().min(10).max(5000).required(),
  category: Joi.string().valid(
    'item_not_received', 'item_not_as_described', 'quality_issue',
    'late_delivery', 'fraud', 'service_not_completed', 'other'
  ).required(),
  desiredResolution: Joi.string().valid('full_refund', 'partial_refund', 'replacement', 'other').required(),
  desiredAmount: Joi.number().positive().precision(2).optional(),
});

export const disputeResponseSchema = Joi.object({
  message: Joi.string().trim().min(1).max(5000).required(),
});

export const resolveDisputeSchema = Joi.object({
  resolution: Joi.string().valid('resolved_buyer', 'resolved_seller', 'resolved_split').required(),
  buyerAmount: Joi.number().min(0).precision(2).optional(),
  sellerAmount: Joi.number().min(0).precision(2).optional(),
  notes: Joi.string().trim().max(5000).optional(),
});

export const kycSubmitSchema = Joi.object({
  documentType: Joi.string().valid('passport', 'drivers_license', 'national_id').required(),
  documentNumber: Joi.string().trim().min(3).max(50).required(),
  dateOfBirth: Joi.date().iso().required(),
  address: Joi.object({
    street: Joi.string().trim().max(200).required(),
    city: Joi.string().trim().max(100).required(),
    state: Joi.string().trim().max(100).required(),
    postalCode: Joi.string().trim().max(20).required(),
    country: Joi.string().trim().length(2).uppercase().required(),
  }).required(),
  ssn: Joi.string().pattern(/^\d{3}-?\d{2}-?\d{4}$/).optional(),
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().valid('created_at', 'updated_at', 'amount', 'status').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  status: Joi.string().optional(),
  type: Joi.string().optional(),
  search: Joi.string().trim().max(200).optional(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().pattern(passwordPattern).required().messages({
    'string.pattern.base': 'Password must contain at least 8 characters, one uppercase, one lowercase, one number, and one special character',
  }),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().pattern(passwordPattern).required(),
});

export const messageSchema = Joi.object({
  transactionId: Joi.string().uuid().required(),
  content: Joi.string().trim().min(1).max(5000).required(),
});
