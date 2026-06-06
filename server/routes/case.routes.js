const express = require('express');
const router = express.Router();
const {
  getCases,
  getCaseById,
  createCase,
  updateCase,
  deleteCase,
  generateCaseSummary,
} = require('../controllers/case.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/:id/summary', authorize('admin', 'analyst'), generateCaseSummary);
router.get('/', getCases);
router.get('/:id', getCaseById);
router.post('/', authorize('admin', 'analyst'), createCase);
router.patch('/:id', authorize('admin', 'analyst'), updateCase);
router.delete('/:id', authorize('admin'), deleteCase);

module.exports = router;
