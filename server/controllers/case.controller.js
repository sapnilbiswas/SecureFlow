const Case = require('../models/Case.model');
const Transaction = require('../models/Transaction.model');
const AuditLog = require('../models/AuditLog.model');
const { createCaseSchema, updateCaseSchema } = require('@secureflow/shared/validators');
const { emitCaseCreated, emitCaseUpdated } = require('../services/socketService');
const { getGeminiModel } = require('../config/gemini');

// ─── GET /api/cases ───────────────────────
const getCases = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

    const [cases, total] = await Promise.all([
      Case.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('transactionId', 'transactionId amount currency merchantName riskScore riskLevel status')
        .populate('assignedTo', 'email fullName')
        .populate('createdBy', 'email fullName')
        .lean(),
      Case.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: cases,
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error('[CaseController] getCases error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/cases/:id ───────────────────
const getCaseById = async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .populate('transactionId')
      .populate('assignedTo', 'email fullName role')
      .populate('createdBy', 'email fullName role')
      .populate('timeline.performedBy', 'email fullName')
      .lean();

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    res.json({ success: true, data: caseDoc });
  } catch (err) {
    console.error('[CaseController] getCaseById error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/cases ──────────────────────
const createCase = async (req, res) => {
  try {
    const { error, value } = createCaseSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    // Verify transaction exists
    const transaction = await Transaction.findById(value.transactionId);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const caseDoc = await Case.create({
      ...value,
      transactionId: transaction._id,
      createdBy: req.user._id,
      timeline: [
        {
          action: 'Case created',
          performedBy: req.user._id,
          note: value.description || 'Manual case creation',
          timestamp: new Date(),
        },
      ],
    });

    await caseDoc.populate(['transactionId', 'createdBy', 'assignedTo']);

    await AuditLog.log({
      userId: req.user._id,
      action: 'CREATE',
      resource: 'Case',
      resourceId: caseDoc._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { caseNumber: caseDoc.caseNumber },
    });

    emitCaseCreated(caseDoc.toJSON ? caseDoc.toJSON() : caseDoc);

    res.status(201).json({ success: true, message: 'Case created', data: caseDoc });
  } catch (err) {
    console.error('[CaseController] createCase error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── PATCH /api/cases/:id ─────────────────
const updateCase = async (req, res) => {
  try {
    const { error, value } = updateCaseSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    // Apply updates
    if (value.status) caseDoc.status = value.status;
    if (value.priority) caseDoc.priority = value.priority;
    if (value.assignedTo) caseDoc.assignedTo = value.assignedTo;
    if (value.resolution) caseDoc.resolution = value.resolution;

    // Add timeline entry for status changes
    if (value.status || value.timelineNote) {
      const action = value.status
        ? `Status changed to "${value.status}"`
        : 'Note added';

      caseDoc.timeline.push({
        action,
        performedBy: req.user._id,
        note: value.timelineNote || (value.status ? `Status updated to ${value.status}` : ''),
        timestamp: new Date(),
      });
    }

    // Set resolvedAt when case is resolved or closed
    if (value.status === 'resolved' || value.status === 'closed') {
      caseDoc.resolvedAt = new Date();
    }

    await caseDoc.save();
    await caseDoc.populate([
      { path: 'transactionId', select: 'transactionId amount currency merchantName riskScore' },
      { path: 'assignedTo', select: 'email fullName' },
      { path: 'createdBy', select: 'email fullName' },
      { path: 'timeline.performedBy', select: 'email fullName' },
    ]);

    await AuditLog.log({
      userId: req.user._id,
      action: 'UPDATE',
      resource: 'Case',
      resourceId: caseDoc._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: value,
    });

    emitCaseUpdated(caseDoc.toJSON ? caseDoc.toJSON() : caseDoc);

    res.json({ success: true, message: 'Case updated', data: caseDoc });
  } catch (err) {
    console.error('[CaseController] updateCase error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── DELETE /api/cases/:id (admin only) ──
const deleteCase = async (req, res) => {
  try {
    const caseDoc = await Case.findByIdAndDelete(req.params.id);
    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    await AuditLog.log({
      userId: req.user._id,
      action: 'DELETE',
      resource: 'Case',
      resourceId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { caseNumber: caseDoc.caseNumber },
    });

    res.json({ success: true, message: 'Case deleted successfully' });
  } catch (err) {
    console.error('[CaseController] deleteCase error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/cases/:id/summary ───────────
const generateCaseSummary = async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .populate('transactionId')
      .populate('assignedTo', 'fullName email')
      .lean();

    if (!caseDoc) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    const transaction = caseDoc.transactionId;
    if (!transaction) {
      return res.status(400).json({ success: false, message: 'Case has no transaction associated' });
    }

    // Get user's recent history for context
    const recentTxns = await Transaction.find({ userId: transaction.userId })
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

    const model = getGeminiModel();
    if (!model) {
      return res.status(503).json({ success: false, message: 'AI service unavailable' });
    }

    const prompt = `
You are an expert fraud investigator AI. Summarize the following fraud case.

CASE DETAIL:
Title: ${caseDoc.title}
Status: ${caseDoc.status}
Priority: ${caseDoc.priority}

FLAGGED TRANSACTION:
Amount: ${transaction.amount} ${transaction.currency}
Merchant: ${transaction.merchantName} (${transaction.merchantCategory})
Location: ${transaction.location?.city}, ${transaction.location?.country}
Device: ${transaction.deviceFingerprint}
Risk Score: ${transaction.riskScore} / 100
Flags: ${transaction.flags?.join(', ')}

USER HISTORY SUMMARY:
User has made ${recentTxns.length} transactions recently.
Average amount: ${(recentTxns.reduce((a, b) => a + b.amount, 0) / (recentTxns.length || 1)).toFixed(2)}

Provide a very concise, professional AI Case Summary in 3-4 sentences. Mention total exposure (the amount of the flagged transaction), the observed anomalies, and end with a clear "Recommended Action: <action>". Do not use markdown formatting like asterisks or bold text, just plain text.
`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text().trim();

    // Save summary to case timeline
    await Case.findByIdAndUpdate(req.params.id, {
      $push: {
        timeline: {
          action: 'AI Case Summary Generated',
          performedBy: req.user._id,
          note: summary,
          timestamp: new Date(),
        }
      }
    });

    res.json({ success: true, data: { summary } });
  } catch (err) {
    console.error('[CaseController] generateCaseSummary error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = { getCases, getCaseById, createCase, updateCase, deleteCase, generateCaseSummary };
