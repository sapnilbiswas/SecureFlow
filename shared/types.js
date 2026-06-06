/**
 * @fileoverview Shared JSDoc type definitions across client and server
 */

/**
 * @typedef {Object} UserDocument
 * @property {string} _id - MongoDB ObjectId
 * @property {string} email - Unique email address
 * @property {string} passwordHash - Bcrypt hashed password
 * @property {'admin'|'analyst'|'viewer'} role - User role
 * @property {string} fullName - Display name
 * @property {boolean} isActive - Whether the account is active
 * @property {Date} [lastLogin] - Last login timestamp
 * @property {string} [refreshToken] - Current refresh token hash
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * @typedef {Object} LocationData
 * @property {string} [country] - Country code or name
 * @property {string} [city] - City name
 * @property {string} [ipAddress] - Client IP address
 * @property {{ lat: number, lng: number }} [coordinates] - Geographic coordinates
 */

/**
 * @typedef {Object} TransactionDocument
 * @property {string} _id - MongoDB ObjectId
 * @property {string} transactionId - External unique transaction ID
 * @property {string} userId - Reference to User document
 * @property {number} amount - Transaction amount
 * @property {string} currency - ISO 4217 currency code (e.g., 'USD')
 * @property {string} [merchantName] - Name of the merchant
 * @property {string} [merchantCategory] - Category of the merchant
 * @property {LocationData} [location] - Transaction location info
 * @property {string} [deviceFingerprint] - Device fingerprint hash
 * @property {Date} timestamp - When the transaction occurred
 * @property {'pending'|'approved'|'flagged'|'blocked'} status
 * @property {number} [riskScore] - 0–100 risk score
 * @property {'low'|'medium'|'high'|'critical'} [riskLevel]
 * @property {string} [geminiExplanation] - Gemini AI explanation
 * @property {string[]} [geminiReasoning] - Detailed reasoning bullets
 * @property {string[]} [flags] - Pre-check fraud flags
 * @property {Object} [rawMetadata] - Arbitrary extra data
 * @property {Date} [processedAt] - When fraud scoring completed
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * @typedef {Object} TimelineEntry
 * @property {string} action - Action label
 * @property {string} performedBy - Reference to User ObjectId
 * @property {string} [note] - Optional note text
 * @property {Date} timestamp - When the action was performed
 */

/**
 * @typedef {Object} CaseDocument
 * @property {string} _id - MongoDB ObjectId
 * @property {string} caseNumber - Auto-generated (CASE-YYYY-XXXX)
 * @property {string} transactionId - Reference to Transaction ObjectId
 * @property {string} [assignedTo] - Reference to User ObjectId
 * @property {string} createdBy - Reference to User ObjectId
 * @property {'open'|'investigating'|'escalated'|'resolved'|'closed'} status
 * @property {'low'|'medium'|'high'|'critical'} priority
 * @property {string} title
 * @property {string} [description]
 * @property {TimelineEntry[]} timeline
 * @property {string} [resolution]
 * @property {Date} [resolvedAt]
 * @property {Date} createdAt
 * @property {Date} updatedAt
 */

/**
 * @typedef {Object} AuditLogDocument
 * @property {string} _id - MongoDB ObjectId
 * @property {string} userId - Reference to User ObjectId
 * @property {string} action - Action performed (e.g., 'CREATE', 'UPDATE')
 * @property {string} resource - Resource type (e.g., 'Transaction', 'Case')
 * @property {string} [resourceId] - Resource document ID
 * @property {string} [ipAddress] - Client IP
 * @property {string} [userAgent] - Client User-Agent
 * @property {Object} [metadata] - Additional context
 * @property {Date} timestamp
 */

/**
 * @typedef {Object} GeminiScoreResult
 * @property {number} riskScore - 0–100 risk score
 * @property {'low'|'medium'|'high'|'critical'} riskLevel
 * @property {string} explanation - Human-readable explanation
 * @property {string[]} reasoning - Detailed reasoning bullets
 * @property {string[]} flags - Fraud flags identified by Gemini
 */

/**
 * @typedef {Object} GeminiAnomalyResult
 * @property {string} summary - Summary of anomaly
 * @property {string[]} anomalies - List of detected anomalies
 * @property {string} recommendation - Recommended action
 */

/**
 * @typedef {Object} GeminiQueryResult
 * @property {string} answer - Answer to the analyst's question
 * @property {string[]} dataPoints - Supporting data points
 * @property {string} confidence - Confidence level ('high'|'medium'|'low')
 */

/**
 * @typedef {Object} FraudAlertPayload
 * @property {string} transactionId - Transaction ID
 * @property {number} riskScore - Risk score (0–100)
 * @property {'low'|'medium'|'high'|'critical'} riskLevel
 * @property {string} explanation - Gemini explanation
 * @property {string} timestamp - ISO 8601 timestamp
 * @property {string[]} flags - Triggered flags
 */

/**
 * @typedef {Object} PaginatedResponse
 * @property {boolean} success
 * @property {any[]} data
 * @property {Object} pagination
 * @property {number} pagination.page
 * @property {number} pagination.limit
 * @property {number} pagination.total
 * @property {number} pagination.totalPages
 * @property {boolean} pagination.hasNextPage
 * @property {boolean} pagination.hasPrevPage
 */

/**
 * @typedef {Object} ApiResponse
 * @property {boolean} success
 * @property {any} [data]
 * @property {string} [message]
 * @property {string} [error]
 */

/**
 * @typedef {Object} AuthTokens
 * @property {string} accessToken - Short-lived JWT
 * @property {string} refreshToken - Long-lived refresh token
 * @property {number} expiresIn - Access token TTL in seconds
 */

/**
 * @typedef {Object} AnalyticsOverview
 * @property {number} totalTransactions
 * @property {number} flaggedToday
 * @property {number} blockedTotal
 * @property {number} avgRiskScore
 * @property {number} openCases
 */

module.exports = {};
