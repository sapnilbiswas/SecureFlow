require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const { Worker } = require('bullmq');
const { connectRedis, getRedisClient } = require('../../config/redis');
const connectDB = require('../../config/db');
const { initGemini } = require('../../config/gemini');
const Transaction = require('../../models/Transaction.model');
const Case = require('../../models/Case.model');
const { runPreChecks, getUserRecentTransactions } = require('../../services/fraudService');
const { scoreFraudTransaction } = require('../../services/geminiService');
const { emitFraudAlert, emitTransactionUpdate } = require('../../services/socketService');
const {
  RISK_THRESHOLDS,
  TRANSACTION_STATUSES,
  CASE_PRIORITIES,
  QUEUE_NAMES,
} = require('@secureflow/shared/constants');

// ─── Bootstrap ────────────────────────────
const bootstrap = async () => {
  connectRedis();
  await connectDB();
  initGemini();
  startWorker();
};

/**
 * Determine case priority from risk score.
 * @param {number} riskScore
 * @returns {string}
 */
const getPriorityFromScore = (riskScore) => {
  if (riskScore >= 90) return CASE_PRIORITIES.CRITICAL;
  if (riskScore >= 75) return CASE_PRIORITIES.HIGH;
  if (riskScore >= 60) return CASE_PRIORITIES.MEDIUM;
  return CASE_PRIORITIES.LOW;
};

/**
 * Process a single fraud scoring job.
 * Implements the 5-step fraud pipeline:
 * 1. Load transaction from DB
 * 2. Run rule-based pre-checks
 * 3. Score with Gemini
 * 4. Persist results
 * 5. Emit socket alert
 * @param {import('bullmq').Job} job
 */
const processJob = async (job) => {
  const { transactionId } = job.data;
  console.log(`[FraudWorker] Processing job ${job.id} — txn: ${transactionId}`);

  // ── Step 1: Load transaction ─────────────
  const transaction = await Transaction.findById(transactionId).lean();
  if (!transaction) {
    throw new Error(`Transaction not found: ${transactionId}`);
  }

  // ── Step 2: Rule-based pre-checks ────────
  const preCheckFlags = await runPreChecks(transaction);
  console.log(`[FraudWorker] Pre-check flags for ${transactionId}:`, preCheckFlags);

  // ── Step 3: Gemini AI scoring ─────────────
  const transactionWithFlags = { ...transaction, flags: preCheckFlags };
  const geminiResult = await scoreFraudTransaction(transactionWithFlags);
  console.log(
    `[FraudWorker] Gemini score for ${transactionId}: ${geminiResult.riskScore} (${geminiResult.riskLevel})`
  );

  // ── Step 4: Persist results ───────────────
  const allFlags = [...new Set([...preCheckFlags, ...(geminiResult.flags || [])])];

  let newStatus = TRANSACTION_STATUSES.APPROVED;
  if (geminiResult.riskScore > RISK_THRESHOLDS.BLOCK_THRESHOLD) {
    newStatus = TRANSACTION_STATUSES.BLOCKED;
  } else if (geminiResult.riskScore > RISK_THRESHOLDS.FLAG_THRESHOLD) {
    newStatus = TRANSACTION_STATUSES.FLAGGED;
  }

  const updatedTransaction = await Transaction.findByIdAndUpdate(
    transactionId,
    {
      $set: {
        riskScore: geminiResult.riskScore,
        riskLevel: geminiResult.riskLevel,
        geminiExplanation: geminiResult.explanation,
        geminiReasoning: geminiResult.reasoning,
        flags: allFlags,
        status: newStatus,
        processedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  // ── Auto-create Case if score > threshold ─
  if (geminiResult.riskScore > RISK_THRESHOLDS.AUTO_CASE_THRESHOLD) {
    try {
      const existingCase = await Case.findOne({ transactionId: transaction._id });
      if (!existingCase) {
        const newCase = await Case.create({
          transactionId: transaction._id,
          createdBy: transaction.userId,
          status: 'open',
          priority: getPriorityFromScore(geminiResult.riskScore),
          title: `Auto-flagged: ${transaction.merchantName || 'Unknown Merchant'} — Risk Score ${geminiResult.riskScore}`,
          description: geminiResult.explanation,
          timeline: [
            {
              action: 'Case auto-created by fraud detection system',
              performedBy: transaction.userId,
              note: `Risk score: ${geminiResult.riskScore}. Flags: ${allFlags.join(', ')}`,
              timestamp: new Date(),
            },
          ],
        });
        console.log(`[FraudWorker] Auto-created case: ${newCase.caseNumber}`);
      }
    } catch (caseErr) {
      console.error('[FraudWorker] Case auto-creation failed:', caseErr.message);
    }
  }

  // ── Step 5: Emit socket alert if flagged ──
  if (
    newStatus === TRANSACTION_STATUSES.FLAGGED ||
    newStatus === TRANSACTION_STATUSES.BLOCKED
  ) {
    emitFraudAlert({
      transactionId: transaction.transactionId,
      _id: transaction._id,
      riskScore: geminiResult.riskScore,
      riskLevel: geminiResult.riskLevel,
      explanation: geminiResult.explanation,
      flags: allFlags,
      status: newStatus,
      amount: transaction.amount,
      currency: transaction.currency,
      merchantName: transaction.merchantName,
      timestamp: new Date().toISOString(),
    });
  }

  emitTransactionUpdate(updatedTransaction);

  console.log(
    `[FraudWorker] Job ${job.id} complete — txn ${transactionId} → status: ${newStatus}`
  );

  return { transactionId, riskScore: geminiResult.riskScore, status: newStatus };
};

/**
 * Start the BullMQ worker.
 */
const startWorker = () => {
  const connection = getRedisClient();

  const worker = new Worker(QUEUE_NAMES.FRAUD_DETECTION, processJob, {
    connection,
    concurrency: 5,
    limiter: {
      max: 10,
      duration: 1000,
    },
  });

  worker.on('completed', (job, result) => {
    console.log(
      `[FraudWorker] ✓ Job ${job.id} completed — score: ${result.riskScore}, status: ${result.status}`
    );
  });

  worker.on('failed', (job, err) => {
    console.error(
      `[FraudWorker] ✗ Job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`
    );
  });

  worker.on('stalled', (jobId) => {
    console.warn(`[FraudWorker] Job ${jobId} stalled and will be retried`);
  });

  worker.on('error', (err) => {
    console.error('[FraudWorker] Worker error:', err.message);
  });

  console.log('[FraudWorker] Worker started and listening for jobs...');
  return worker;
};

bootstrap().catch((err) => {
  console.error('[FraudWorker] Fatal bootstrap error:', err);
  process.exit(1);
});
