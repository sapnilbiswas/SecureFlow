const express = require('express');
const router = express.Router();
const {
  handleNaturalLanguageQuery,
  handleExplainAnomaly,
} = require('../controllers/ai.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter');

router.use(authenticate);

router.post('/query', aiLimiter, handleNaturalLanguageQuery);
router.get('/explain/:txnId', aiLimiter, handleExplainAnomaly);

module.exports = router;
