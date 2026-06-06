const Redis = require('ioredis');

let redisClient = null;

/**
 * Create and connect an ioredis client.
 * Retries automatically via ioredis built-in reconnect strategy.
 * @returns {Redis} The connected Redis client instance
 */
const connectRedis = () => {
  const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

  redisClient = new Redis(REDIS_URL, {
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
    lazyConnect: false,
    retryStrategy: (times) => {
      const delay = Math.min(times * 100, 3000);
      console.log(`[Redis] Reconnecting attempt ${times} in ${delay}ms...`);
      return delay;
    },
  });

  redisClient.on('connect', () => {
    console.log(`Redis connected: ${REDIS_URL.replace(/redis:\/\//, '')}`);
  });

  redisClient.on('ready', () => {
    console.log('[Redis] Client ready and accepting commands');
  });

  redisClient.on('error', (err) => {
    console.error('[Redis] Connection error:', err.message);
  });

  redisClient.on('close', () => {
    console.warn('[Redis] Connection closed');
  });

  redisClient.on('reconnecting', () => {
    console.log('[Redis] Reconnecting...');
  });

  return redisClient;
};

/**
 * Get the existing Redis client instance.
 * @returns {Redis}
 */
const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
};

module.exports = { connectRedis, getRedisClient };
