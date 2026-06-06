const mongoose = require('mongoose');
const { CASE_STATUSES, CASE_PRIORITIES } = require('@secureflow/shared/constants');

const timelineEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const caseSchema = new mongoose.Schema(
  {
    caseNumber: {
      type: String,
      unique: true,
      trim: true,
      index: true,
    },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: [true, 'Transaction reference is required'],
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created-by user is required'],
    },
    status: {
      type: String,
      enum: {
        values: Object.values(CASE_STATUSES),
        message: 'Invalid case status',
      },
      default: CASE_STATUSES.OPEN,
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: Object.values(CASE_PRIORITIES),
        message: 'Invalid case priority',
      },
      default: CASE_PRIORITIES.MEDIUM,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Case title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    timeline: [timelineEntrySchema],
    resolution: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    resolvedAt: {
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
caseSchema.index({ status: 1, priority: -1, createdAt: -1 });
caseSchema.index({ assignedTo: 1, status: 1 });

// ─── Pre-save: auto-generate caseNumber ──
caseSchema.pre('save', async function (next) {
  if (this.isNew && !this.caseNumber) {
    const year = new Date().getFullYear();
    const count = await this.constructor.countDocuments();
    const seq = String(count + 1).padStart(4, '0');
    this.caseNumber = `CASE-${year}-${seq}`;
  }
  next();
});

const Case = mongoose.model('Case', caseSchema);

module.exports = Case;
