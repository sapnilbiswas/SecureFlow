const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * Retries with exponential backoff up to 5 times.
 */
const connectDB = async () => {
  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/secureflow';
  let retries = 0;
  const MAX_RETRIES = 5;

  while (retries < MAX_RETRIES) {
    try {
      const conn = await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      console.log(
        `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
      );

      mongoose.connection.on('error', (err) => {
        console.error('[MongoDB] Connection error:', err);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('[MongoDB] Disconnected. Reconnecting...');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('[MongoDB] Reconnected successfully');
      });

      return conn;
    } catch (err) {
      retries++;
      const delay = Math.min(1000 * 2 ** retries, 30000);
      console.error(
        `[MongoDB] Connection attempt ${retries}/${MAX_RETRIES} failed: ${err.message}`
      );
      if (retries === MAX_RETRIES) {
        console.error('[MongoDB] Max retries reached. Exiting process.');
        process.exit(1);
      }
      console.log(`[MongoDB] Retrying in ${delay / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

module.exports = connectDB;
