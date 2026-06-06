const mongoose = require('mongoose');
const {
  TRANSACTION_STATUSES,
  RISK_LEVELS,
} = require('@secureflow/shared/constants');

const locationSchema = new mongoose.Schema(
  {
    country: { type: String, trim: true },
    city: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
  },
  { _id: false }
);

const transactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: [true, 'Transaction ID is required'],
      unique: true,
      trim: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be positive'],
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
      maxlength: 3,
    },
    merchantName: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    merchantCategory: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    location: locationSchema,
    deviceFingerprint: {
      type: String,
      trim: true,
      maxlength: 500,
      index: true,
    },
    biometrics: {
      timeToSubmit: { type: Number },
      mouseVelocityVariance: { type: Number },
      backspaceCount: { type: Number },
      botProbability: { type: Number, min: 0, max: 1 },
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(TRANSACTION_STATUSES),
        message: 'Invalid transaction status',
      },
      default: TRANSACTION_STATUSES.PENDING,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      index: true,
    },
    riskLevel: {
      type: String,
      enum: {
        values: Object.values(RISK_LEVELS),
        message: 'Invalid risk level',
      },
    },
    geminiExplanation: {
      type: String,
      maxlength: 2000,
    },
    geminiReasoning: [
      {
        type: String,
        maxlength: 500,
      },
    ],
    flags: [
      {
        type: String,
        trim: true,
      },
    ],
    rawMetadata: {
      type: mongoose.Schema.Types.Mixed,
    },
    processedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ─── Compound Indexes ─────────────────────
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ riskScore: -1, status: 1 });
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ riskLevel: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;
