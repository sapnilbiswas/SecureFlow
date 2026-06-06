/**
 * @fileoverview Shared constants across client and server
 */

/** Risk level classifications */
const RISK_LEVELS = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

/** Risk score thresholds */
const RISK_THRESHOLDS = Object.freeze({
  LOW_MAX: 30,
  MEDIUM_MAX: 60,
  HIGH_MAX: 85,
  CRITICAL_MIN: 85,
  FLAG_THRESHOLD: 60,
  BLOCK_THRESHOLD: 85,
  AUTO_CASE_THRESHOLD: 70,
});

/** Transaction statuses */
const TRANSACTION_STATUSES = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  FLAGGED: 'flagged',
  BLOCKED: 'blocked',
});

/** Case statuses */
const CASE_STATUSES = Object.freeze({
  OPEN: 'open',
  INVESTIGATING: 'investigating',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

/** Case priority levels */
const CASE_PRIORITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

/** User roles */
const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  ANALYST: 'analyst',
  VIEWER: 'viewer',
});

/** Merchant category codes */
const MERCHANT_CATEGORIES = Object.freeze([
  'retail',
  'grocery',
  'restaurant',
  'travel',
  'entertainment',
  'healthcare',
  'utilities',
  'financial',
  'online',
  'other',
]);

/** Transaction types */
const TRANSACTION_TYPES = Object.freeze({
  PURCHASE: 'purchase',
  TRANSFER: 'transfer',
  WITHDRAWAL: 'withdrawal',
  DEPOSIT: 'deposit',
  REFUND: 'refund',
});

/** Fraud flags */
const FRAUD_FLAGS = Object.freeze({
  LARGE_AMOUNT: 'large_amount',
  GEO_ANOMALY: 'geo_anomaly',
  VELOCITY_BREACH: 'velocity_breach',
  NEW_DEVICE: 'new_device',
  UNUSUAL_HOUR: 'unusual_hour',
  HIGH_RISK_MERCHANT: 'high_risk_merchant',
  FOREIGN_TRANSACTION: 'foreign_transaction',
  BOT_BEHAVIOR: 'bot_behavior',
  UNFAMILIAR_TYPING: 'unfamiliar_typing',
  GRAPH_SHARED_DEVICE: 'graph_shared_device',
  GRAPH_IP_VELOCITY_BREACH: 'graph_ip_velocity_breach',
});

/** Socket.IO event names */
const SOCKET_EVENTS = Object.freeze({
  FRAUD_ALERT: 'fraud:alert',
  TRANSACTION_UPDATED: 'transaction:updated',
  CASE_CREATED: 'case:created',
  CASE_UPDATED: 'case:updated',
  JOIN_ROOM: 'join:room',
  LEAVE_ROOM: 'leave:room',
});

/** Socket.IO room names */
const SOCKET_ROOMS = Object.freeze({
  FRAUD_ALERTS: 'fraud-alerts',
  DASHBOARD: 'dashboard',
  ANALYSTS: 'analysts',
});

/** Pagination defaults */
const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
});

/** BullMQ queue names */
const QUEUE_NAMES = Object.freeze({
  FRAUD_DETECTION: 'fraud-detection',
});

/** Large amount threshold in USD */
const LARGE_AMOUNT_THRESHOLD = 10000;

/** Velocity check window in minutes */
const VELOCITY_WINDOW_MINUTES = 10;

/** Maximum transactions in velocity window before flagging */
const VELOCITY_MAX_TRANSACTIONS = 5;

/** Unusual hour range (0–6 = night/early morning) */
const UNUSUAL_HOUR_START = 0;
const UNUSUAL_HOUR_END = 6;

module.exports = {
  RISK_LEVELS,
  RISK_THRESHOLDS,
  TRANSACTION_STATUSES,
  CASE_STATUSES,
  CASE_PRIORITIES,
  USER_ROLES,
  MERCHANT_CATEGORIES,
  TRANSACTION_TYPES,
  FRAUD_FLAGS,
  SOCKET_EVENTS,
  SOCKET_ROOMS,
  PAGINATION,
  QUEUE_NAMES,
  LARGE_AMOUNT_THRESHOLD,
  VELOCITY_WINDOW_MINUTES,
  VELOCITY_MAX_TRANSACTIONS,
  UNUSUAL_HOUR_START,
  UNUSUAL_HOUR_END,
};
