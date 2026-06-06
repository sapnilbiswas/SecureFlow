const Transaction = require('../models/Transaction.model');
const {
  FRAUD_FLAGS,
  LARGE_AMOUNT_THRESHOLD,
  VELOCITY_WINDOW_MINUTES,
  VELOCITY_MAX_TRANSACTIONS,
  UNUSUAL_HOUR_START,
  UNUSUAL_HOUR_END,
} = require('@secureflow/shared/constants');

/**
 * Run rule-based pre-checks on a transaction before Gemini scoring.
 * Returns an array of triggered flag strings.
 *
 * @param {Object} transaction - The transaction document (plain object)
 * @returns {Promise<string[]>} - Array of flag strings
 */
const runPreChecks = async (transaction) => {
  const flags = [];
  const txTime = transaction.timestamp ? new Date(transaction.timestamp) : new Date();
  const hour = txTime.getUTCHours();

  // ── Flag 1: Large Amount ─────────────────
  if (transaction.amount > LARGE_AMOUNT_THRESHOLD) {
    flags.push(FRAUD_FLAGS.LARGE_AMOUNT);
    console.log(
      `[FraudService] Flag: LARGE_AMOUNT — $${transaction.amount} exceeds $${LARGE_AMOUNT_THRESHOLD}`
    );
  }

  // ── Flag 2: Geo Anomaly (foreign country + unusual hour) ─
  const isUnusualHour = hour >= UNUSUAL_HOUR_START && hour < UNUSUAL_HOUR_END;
  const isForeignTransaction =
    transaction.location?.country &&
    transaction.location.country.toUpperCase() !== 'US' &&
    transaction.location.country.toUpperCase() !== 'USA' &&
    transaction.location.country.toUpperCase() !== 'UNITED STATES';

  if (isForeignTransaction && isUnusualHour) {
    flags.push(FRAUD_FLAGS.GEO_ANOMALY);
    console.log(
      `[FraudService] Flag: GEO_ANOMALY — Foreign country (${transaction.location.country}) at hour ${hour} UTC`
    );
  }

  if (isForeignTransaction) {
    flags.push(FRAUD_FLAGS.FOREIGN_TRANSACTION);
  }

  if (isUnusualHour) {
    flags.push(FRAUD_FLAGS.UNUSUAL_HOUR);
  }

  // ── Flag 3: Velocity Breach ───────────────
  try {
    const windowStart = new Date(txTime.getTime() - VELOCITY_WINDOW_MINUTES * 60 * 1000);
    const recentCount = await Transaction.countDocuments({
      userId: transaction.userId,
      timestamp: { $gte: windowStart, $lt: txTime },
      _id: { $ne: transaction._id },
    });

    if (recentCount >= VELOCITY_MAX_TRANSACTIONS) {
      flags.push(FRAUD_FLAGS.VELOCITY_BREACH);
      console.log(
        `[FraudService] Flag: VELOCITY_BREACH — ${recentCount} transactions in last ${VELOCITY_WINDOW_MINUTES} min`
      );
    }
  } catch (err) {
    console.error('[FraudService] Velocity check error:', err.message);
  }

  // ── Flag 4: New Device Fingerprint ─────────
  if (transaction.deviceFingerprint) {
    try {
      const knownDevice = await Transaction.exists({
        userId: transaction.userId,
        deviceFingerprint: transaction.deviceFingerprint,
        _id: { $ne: transaction._id },
        status: { $in: ['approved', 'flagged', 'blocked'] },
      });

      if (!knownDevice) {
        flags.push(FRAUD_FLAGS.NEW_DEVICE);
        console.log(
          `[FraudService] Flag: NEW_DEVICE — Unknown device fingerprint for this user`
        );
      }
    } catch (err) {
      console.error('[FraudService] Device check error:', err.message);
    }
  }

  // ── Flag 5: High-Risk Merchant Category ────
  const highRiskCategories = ['gambling', 'crypto', 'wire_transfer', 'adult', 'firearms'];
  if (
    transaction.merchantCategory &&
    highRiskCategories.includes(transaction.merchantCategory.toLowerCase())
  ) {
    flags.push(FRAUD_FLAGS.HIGH_RISK_MERCHANT);
    console.log(
      `[FraudService] Flag: HIGH_RISK_MERCHANT — Category: ${transaction.merchantCategory}`
    );
  }

  // ── Flag 6: Behavioral Biometrics ──────────
  if (transaction.biometrics) {
    const { botProbability, backspaceCount, mouseVelocityVariance } = transaction.biometrics;
    if (botProbability > 0.8) {
      flags.push(FRAUD_FLAGS.BOT_BEHAVIOR);
      console.log(`[FraudService] Flag: BOT_BEHAVIOR — High bot probability: ${botProbability}`);
    }
    if (backspaceCount > 10 || mouseVelocityVariance > 800) {
      flags.push(FRAUD_FLAGS.UNFAMILIAR_TYPING);
      console.log(`[FraudService] Flag: UNFAMILIAR_TYPING — Backspaces: ${backspaceCount}, Variance: ${mouseVelocityVariance}`);
    }
  }

  // ── Flag 7: Graph-Based Fraud Detection ────
  try {
    const graphWindowStart = new Date(txTime.getTime() - 24 * 60 * 60 * 1000); // 24 hours
    
    if (transaction.deviceFingerprint) {
      const sharedDeviceUsers = await Transaction.distinct('userId', {
        deviceFingerprint: transaction.deviceFingerprint,
        userId: { $ne: transaction.userId },
        timestamp: { $gte: graphWindowStart }
      });
      if (sharedDeviceUsers.length > 0) {
        flags.push(FRAUD_FLAGS.GRAPH_SHARED_DEVICE);
        console.log(`[FraudService] Flag: GRAPH_SHARED_DEVICE — Device used by ${sharedDeviceUsers.length} other users`);
      }
    }

    if (transaction.location && transaction.location.ipAddress) {
      const ipVelocityWindow = new Date(txTime.getTime() - VELOCITY_WINDOW_MINUTES * 60 * 1000);
      const sharedIpUsers = await Transaction.distinct('userId', {
        'location.ipAddress': transaction.location.ipAddress,
        userId: { $ne: transaction.userId },
        timestamp: { $gte: ipVelocityWindow }
      });
      if (sharedIpUsers.length >= 2) {
        flags.push(FRAUD_FLAGS.GRAPH_IP_VELOCITY_BREACH);
        console.log(`[FraudService] Flag: GRAPH_IP_VELOCITY_BREACH — IP used by ${sharedIpUsers.length} other users rapidly`);
      }
    }
  } catch (err) {
    console.error('[FraudService] Graph check error:', err.message);
  }

  return [...new Set(flags)]; // deduplicate
};

/**
 * Fetch the last N transactions for a user (for anomaly context).
 * @param {string} userId
 * @param {number} [limit=10]
 * @param {string} [excludeId] - Transaction ID to exclude
 * @returns {Promise<Object[]>}
 */
const getUserRecentTransactions = async (userId, limit = 10, excludeId = null) => {
  try {
    const query = { userId };
    if (excludeId) query._id = { $ne: excludeId };

    return await Transaction.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .select('amount currency merchantName merchantCategory location timestamp status riskScore')
      .lean();
  } catch (err) {
    console.error('[FraudService] getUserRecentTransactions error:', err.message);
    return [];
  }
};

module.exports = { runPreChecks, getUserRecentTransactions };
