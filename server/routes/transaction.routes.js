const express = require('express');
const router = express.Router();
const {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransactionStatus,
  getAnalyticsOverview,
  getAnalyticsTrends,
  getRiskDistribution,
} = require('../controllers/transaction.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { transactionIngestLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authenticate);

// Transaction CRUD
router.get('/', getTransactions);
router.get('/:id', getTransactionById);
router.post('/', transactionIngestLimiter, createTransaction);
router.patch('/:id/status', authorize('admin', 'analyst'), updateTransactionStatus);

// Analytics sub-routes
router.get('/analytics/overview', getAnalyticsOverview);
router.get('/analytics/trends', getAnalyticsTrends);
router.get('/analytics/risk-distribution', getRiskDistribution);

module.exports = router;
