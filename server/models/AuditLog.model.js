const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    resource: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    resourceId: {
      type: String,
      trim: true,
    },
    ipAddress: {
      type: String,
      trim: true,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    // No timestamps: true — timestamp field serves that purpose
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ─── Compound Indexes ─────────────────────
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ resource: 1, action: 1, timestamp: -1 });

// ─── TTL Index: auto-delete logs older than 90 days ─
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7_776_000 });

/**
 * Static helper to quickly write an audit entry.
 * @param {Object} params
 * @param {string} params.userId
 * @param {string} params.action
 * @param {string} params.resource
 * @param {string} [params.resourceId]
 * @param {string} [params.ipAddress]
 * @param {string} [params.userAgent]
 * @param {Object} [params.metadata]
 */
auditLogSchema.statics.log = function ({
  userId,
  action,
  resource,
  resourceId,
  ipAddress,
  userAgent,
  metadata,
}) {
  return this.create({
    userId,
    action,
    resource,
    resourceId,
    ipAddress,
    userAgent,
    metadata,
  }).catch((err) => {
    console.error('[AuditLog] Failed to write audit entry:', err.message);
  });
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
