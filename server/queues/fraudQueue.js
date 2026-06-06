const { Queue } = require('bullmq');
const { getRedisClient } = require('../config/redis');
const { QUEUE_NAMES } = require('@secureflow/shared/constants');

let fraudQueue = null;

/**
 * Initialize and return the BullMQ fraud detection queue.
 * Uses the shared Redis connection from config/redis.js.
 * @returns {Queue}
 */
const getFraudQueue = () => {
  if (!fraudQueue) {
    const connection = getRedisClient();

    fraudQueue = new Queue(QUEUE_NAMES.FRAUD_DETECTION, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          count: 1000,
          age: 24 * 60 * 60, // keep for 24h
        },
        removeOnFail: {
          count: 500,
          age: 7 * 24 * 60 * 60, // keep failed for 7 days
        },
      },
    });

    fraudQueue.on('error', (err) => {
      console.error(`[FraudQueue] Queue error: ${err.message}`);
    });

    console.log(`[FraudQueue] Queue initialized: ${QUEUE_NAMES.FRAUD_DETECTION}`);
  }

  return fraudQueue;
};

/**
 * Add a transaction scoring job to the fraud queue.
 * @param {string} transactionId - MongoDB ObjectId string
 * @param {Object} transactionData - Serializable transaction data
 * @returns {Promise<import('bullmq').Job>}
 */
const addFraudScoringJob = async (transactionId, transactionData) => {
  const queue = getFraudQueue();

  const job = await queue.add(
    'score-transaction',
    { transactionId, transactionData },
    {
      jobId: `fraud-${transactionId}`,
      priority: transactionData.amount > 10000 ? 1 : 2, // high-value = higher priority
    }
  );

  console.log(`[FraudQueue] Job added — ID: ${job.id}, txn: ${transactionId}`);
  return job;
};

module.exports = { getFraudQueue, addFraudScoringJob };
