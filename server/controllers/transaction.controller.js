const Transaction = require('../models/Transaction.model');
const AuditLog = require('../models/AuditLog.model');
const { addFraudScoringJob } = require('../queues/fraudQueue');
const {
  transactionIngestSchema,
  transactionStatusUpdateSchema,
  transactionQuerySchema,
} = require('@secureflow/shared/validators');
const { PAGINATION } = require('@secureflow/shared/constants');

// ─── GET /api/transactions ────────────────
const getTransactions = async (req, res) => {
  try {
    const { error, value } = transactionQuerySchema.validate(req.query, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const { page, limit, status, riskLevel, startDate, endDate, merchant, userId, sortBy, sortOrder } = value;
    const skip = (page - 1) * limit;

    const filter = {};
    if (status) filter.status = status;
    if (riskLevel) filter.riskLevel = riskLevel;
    if (userId) filter.userId = userId;
    if (merchant) filter.merchantName = { $regex: merchant, $options: 'i' };
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const sortOptions = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('userId', 'email fullName')
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error('[TxnController] getTransactions error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/transactions/:id ────────────
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('userId', 'email fullName role')
      .lean();

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, data: transaction });
  } catch (err) {
    console.error('[TxnController] getTransactionById error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/transactions ───────────────
const createTransaction = async (req, res) => {
  try {
    const { error, value } = transactionIngestSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    // Check for duplicate transactionId
    const existing = await Transaction.findOne({ transactionId: value.transactionId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Transaction ${value.transactionId} already exists`,
      });
    }

    const transaction = await Transaction.create({
      ...value,
      status: 'pending',
    });

    // Add to BullMQ fraud queue
    await addFraudScoringJob(transaction._id.toString(), transaction.toObject());

    await AuditLog.log({
      userId: req.user._id,
      action: 'CREATE',
      resource: 'Transaction',
      resourceId: transaction._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { transactionId: transaction.transactionId, amount: transaction.amount },
    });

    res.status(202).json({
      success: true,
      message: 'Transaction received and queued for fraud analysis',
      data: transaction,
    });
  } catch (err) {
    console.error('[TxnController] createTransaction error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── PATCH /api/transactions/:id/status ──
const updateTransactionStatus = async (req, res) => {
  try {
    const { error, value } = transactionStatusUpdateSchema.validate(req.body, {
      abortEarly: false,
    });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { $set: { status: value.status } },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    await AuditLog.log({
      userId: req.user._id,
      action: 'UPDATE_STATUS',
      resource: 'Transaction',
      resourceId: transaction._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { newStatus: value.status },
    });

    res.json({ success: true, message: 'Status updated', data: transaction });
  } catch (err) {
    console.error('[TxnController] updateTransactionStatus error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/analytics/overview ─────────
const getAnalyticsOverview = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, flaggedToday, blocked, avgResult, openCases] = await Promise.all([
      Transaction.countDocuments(),
      Transaction.countDocuments({ status: 'flagged', createdAt: { $gte: todayStart } }),
      Transaction.countDocuments({ status: 'blocked' }),
      Transaction.aggregate([
        { $match: { riskScore: { $exists: true, $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$riskScore' } } },
      ]),
      require('../models/Case.model').countDocuments({ status: 'open' }),
    ]);

    const avgRiskScore = avgResult.length > 0 ? Math.round(avgResult[0].avg) : 0;

    res.json({
      success: true,
      data: {
        totalTransactions: total,
        flaggedToday,
        blockedTotal: blocked,
        avgRiskScore,
        openCases,
      },
    });
  } catch (err) {
    console.error('[TxnController] getAnalyticsOverview error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/analytics/trends ───────────
const getAnalyticsTrends = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const trends = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
          status: { $in: ['flagged', 'blocked'] },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
          avgRiskScore: { $avg: '$riskScore' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          count: 1,
          avgRiskScore: { $round: ['$avgRiskScore', 1] },
        },
      },
    ]);

    res.json({ success: true, data: trends });
  } catch (err) {
    console.error('[TxnController] getAnalyticsTrends error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/analytics/risk-distribution ─
const getRiskDistribution = async (req, res) => {
  try {
    const distribution = await Transaction.aggregate([
      { $match: { riskLevel: { $exists: true, $ne: null } } },
      { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
      { $project: { _id: 0, riskLevel: '$_id', count: 1 } },
    ]);

    res.json({ success: true, data: distribution });
  } catch (err) {
    console.error('[TxnController] getRiskDistribution error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransactionStatus,
  getAnalyticsOverview,
  getAnalyticsTrends,
  getRiskDistribution,
};
