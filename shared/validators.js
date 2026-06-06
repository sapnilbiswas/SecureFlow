/**
 * @fileoverview Joi validation schemas shared across client and server
 */

const Joi = require('joi');
const { TRANSACTION_STATUSES, RISK_LEVELS, USER_ROLES } = require('./constants');

// ─────────────────────────────────────────
//  Transaction Schemas
// ─────────────────────────────────────────

const transactionIngestSchema = Joi.object({
  transactionId: Joi.string().max(100).required().messages({
    'string.base': 'Transaction ID must be a string',
    'any.required': 'Transaction ID is required',
  }),
  userId: Joi.string().required().messages({
    'any.required': 'User ID is required',
  }),
  amount: Joi.number().positive().max(10_000_000).required().messages({
    'number.base': 'Amount must be a number',
    'number.positive': 'Amount must be positive',
    'any.required': 'Amount is required',
  }),
  currency: Joi.string().length(3).uppercase().default('USD'),
  merchantName: Joi.string().max(200).optional(),
  merchantCategory: Joi.string().max(100).optional(),
  location: Joi.object({
    country: Joi.string().max(100).optional(),
    city: Joi.string().max(100).optional(),
    ipAddress: Joi.string().ip().optional(),
    coordinates: Joi.object({
      lat: Joi.number().min(-90).max(90).optional(),
      lng: Joi.number().min(-180).max(180).optional(),
    }).optional(),
  }).optional(),
  deviceFingerprint: Joi.string().max(500).optional(),
  biometrics: Joi.object({
    timeToSubmit: Joi.number().optional(),
    mouseVelocityVariance: Joi.number().optional(),
    backspaceCount: Joi.number().optional(),
    botProbability: Joi.number().min(0).max(1).optional(),
  }).optional(),
  timestamp: Joi.date().iso().optional(),
  rawMetadata: Joi.object().optional(),
});

const transactionStatusUpdateSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(TRANSACTION_STATUSES))
    .required()
    .messages({
      'any.only': `Status must be one of: ${Object.values(TRANSACTION_STATUSES).join(', ')}`,
      'any.required': 'Status is required',
    }),
});

const transactionQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...Object.values(TRANSACTION_STATUSES)).optional(),
  riskLevel: Joi.string().valid(...Object.values(RISK_LEVELS)).optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
  merchant: Joi.string().max(200).optional(),
  userId: Joi.string().optional(),
  sortBy: Joi.string().valid('timestamp', 'amount', 'riskScore', 'createdAt').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

// ─────────────────────────────────────────
//  Auth Schemas
// ─────────────────────────────────────────

const registerSchema = Joi.object({
  email: Joi.string().email().lowercase().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters',
      'string.pattern.base':
        'Password must contain uppercase, lowercase, number, and special character',
      'any.required': 'Password is required',
    }),
  fullName: Joi.string().min(2).max(100).required().messages({
    'any.required': 'Full name is required',
  }),
  role: Joi.string().valid(...Object.values(USER_ROLES)).default('viewer'),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

const googleLoginSchema = Joi.object({
  credential: Joi.string().required(),
});

// ─────────────────────────────────────────
//  User Schemas
// ─────────────────────────────────────────

const createUserSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required(),
  fullName: Joi.string().min(2).max(100).required(),
  role: Joi.string().valid(...Object.values(USER_ROLES)).required(),
});

const updateUserSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).optional(),
  role: Joi.string().valid(...Object.values(USER_ROLES)).optional(),
  isActive: Joi.boolean().optional(),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .optional(),
}).min(1);

// ─────────────────────────────────────────
//  Case Schemas
// ─────────────────────────────────────────

const createCaseSchema = Joi.object({
  transactionId: Joi.string().required(),
  assignedTo: Joi.string().optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'critical').default('medium'),
  title: Joi.string().min(5).max(200).required(),
  description: Joi.string().max(2000).optional(),
});

const updateCaseSchema = Joi.object({
  status: Joi.string().valid('open', 'investigating', 'escalated', 'resolved', 'closed').optional(),
  priority: Joi.string().valid('low', 'medium', 'high', 'critical').optional(),
  assignedTo: Joi.string().optional(),
  resolution: Joi.string().max(2000).optional(),
  timelineNote: Joi.string().max(1000).optional(),
}).min(1);

// ─────────────────────────────────────────
//  AI Query Schema
// ─────────────────────────────────────────

const aiQuerySchema = Joi.object({
  question: Joi.string().min(5).max(1000).required().messages({
    'string.min': 'Question must be at least 5 characters',
    'any.required': 'Question is required',
  }),
});

// ─────────────────────────────────────────
//  Exports
// ─────────────────────────────────────────

module.exports = {
  transactionIngestSchema,
  transactionStatusUpdateSchema,
  transactionQuerySchema,
  registerSchema,
  loginSchema,
  googleLoginSchema,
  createUserSchema,
  updateUserSchema,
  createCaseSchema,
  updateCaseSchema,
  aiQuerySchema,
};
