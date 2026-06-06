const Transaction = require('../models/Transaction.model');
const { naturalLanguageQuery, explainAnomaly } = require('../services/geminiService');
const { getUserRecentTransactions } = require('../services/fraudService');
const { aiQuerySchema } = require('@secureflow/shared/validators');

// ─── POST /api/ai/query ───────────────────
const handleNaturalLanguageQuery = async (req, res) => {
  try {
    const { error, value } = aiQuerySchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const { question } = value;

    // Build aggregated stats for Gemini context
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalTransactions,
      pendingCount,
      approvedCount,
      flaggedCount,
      blockedCount,
      flaggedToday,
      avgRiskResult,
      riskDistribution,
      topMerchants,
      recentFlaggedTxns,
    ] = await Promise.all([
      Transaction.countDocuments(),
      Transaction.countDocuments({ status: 'pending' }),
      Transaction.countDocuments({ status: 'approved' }),
      Transaction.countDocuments({ status: 'flagged' }),
      Transaction.countDocuments({ status: 'blocked' }),
      Transaction.countDocuments({ status: { $in: ['flagged', 'blocked'] }, createdAt: { $gte: todayStart } }),
      Transaction.aggregate([
        { $match: { riskScore: { $exists: true } } },
        { $group: { _id: null, avg: { $avg: '$riskScore' }, max: { $max: '$riskScore' } } },
      ]),
      Transaction.aggregate([
        { $match: { riskLevel: { $exists: true } } },
        { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { merchantName: { $exists: true, $ne: null } } },
        { $group: { _id: '$merchantName', count: { $sum: 1 }, flagged: { $sum: { $cond: [{ $in: ['$status', ['flagged', 'blocked']] }, 1, 0] } } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Transaction.find({ status: { $in: ['flagged', 'blocked'] } })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('transactionId amount merchantName riskScore riskLevel createdAt')
        .lean(),
    ]);

    const aggregatedStats = {
      overview: {
        totalTransactions,
        pending: pendingCount,
        approved: approvedCount,
        flagged: flaggedCount,
        blocked: blockedCount,
        flaggedToday,
        averageRiskScore: avgRiskResult[0]?.avg ? Math.round(avgRiskResult[0].avg) : 0,
        maxRiskScore: avgRiskResult[0]?.max || 0,
      },
      riskDistribution: riskDistribution.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      topMerchants: topMerchants.map((m) => ({
        merchant: m._id,
        totalTransactions: m.count,
        flaggedTransactions: m.flagged,
      })),
      recentFlaggedTransactions: recentFlaggedTxns,
      queriedAt: new Date().toISOString(),
    };

    const result = await naturalLanguageQuery(question, aggregatedStats);

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('[AIController] handleNaturalLanguageQuery error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/ai/explain/:txnId ───────────
const handleExplainAnomaly = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      $or: [
        { _id: req.params.txnId.match(/^[a-f\d]{24}$/i) ? req.params.txnId : null },
        { transactionId: req.params.txnId },
      ],
    }).lean();

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (!['flagged', 'blocked'].includes(transaction.status)) {
      return res.status(400).json({
        success: false,
        message: 'Anomaly explanation is only available for flagged or blocked transactions',
      });
    }

    const recentTransactions = await getUserRecentTransactions(
      transaction.userId,
      10,
      transaction._id
    );

    const explanation = await explainAnomaly(
      transaction.transactionId,
      transaction,
      recentTransactions
    );

    res.json({ success: true, data: { transaction, explanation } });
  } catch (err) {
    console.error('[AIController] handleExplainAnomaly error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = { handleNaturalLanguageQuery, handleExplainAnomaly };
