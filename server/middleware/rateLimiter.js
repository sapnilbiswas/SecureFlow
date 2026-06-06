const rateLimit = require('express-rate-limit');

/**
 * General API rate limiter: 100 requests / 15 minutes per IP
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

/**
 * Auth route limiter: 10 requests / 15 minutes per IP
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

/**
 * AI endpoint limiter: 30 requests / minute per IP
 */
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI request limit exceeded. Please wait before making more AI queries.',
  },
  skip: (req) => process.env.NODE_ENV === 'test',
});

/**
 * Transaction ingest limiter: 200 requests / minute per IP
 */
const transactionIngestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Transaction ingest rate limit exceeded.',
  },
});

module.exports = {
  generalLimiter,
  authLimiter,
  aiLimiter,
  transactionIngestLimiter,
};
