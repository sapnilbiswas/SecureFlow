const { SOCKET_EVENTS, SOCKET_ROOMS } = require('@secureflow/shared/constants');

let ioInstance = null;

/**
 * Register the Socket.IO server instance for use across services.
 * @param {import('socket.io').Server} io
 */
const registerIO = (io) => {
  ioInstance = io;
};

/**
 * Get the registered Socket.IO instance.
 * @returns {import('socket.io').Server}
 */
const getIO = () => {
  if (!ioInstance) {
    throw new Error('[SocketService] Socket.IO not initialized. Call registerIO() first.');
  }
  return ioInstance;
};

/**
 * Emit a fraud alert to all clients in the fraud-alerts room.
 * @param {import('@secureflow/shared/types').FraudAlertPayload} payload
 */
const emitFraudAlert = (payload) => {
  try {
    const io = getIO();
    io.to(SOCKET_ROOMS.FRAUD_ALERTS).emit(SOCKET_EVENTS.FRAUD_ALERT, {
      ...payload,
      timestamp: payload.timestamp || new Date().toISOString(),
    });
    console.log(
      `[SocketService] Fraud alert emitted — txn: ${payload.transactionId}, score: ${payload.riskScore}`
    );
  } catch (err) {
    console.error('[SocketService] emitFraudAlert error:', err.message);
  }
};

/**
 * Emit a transaction update event to all dashboard subscribers.
 * @param {Object} transaction
 */
const emitTransactionUpdate = (transaction) => {
  try {
    const io = getIO();
    io.to(SOCKET_ROOMS.DASHBOARD).emit(SOCKET_EVENTS.TRANSACTION_UPDATED, transaction);
  } catch (err) {
    console.error('[SocketService] emitTransactionUpdate error:', err.message);
  }
};

/**
 * Emit a new case created event to all analyst subscribers.
 * @param {Object} caseDoc
 */
const emitCaseCreated = (caseDoc) => {
  try {
    const io = getIO();
    io.to(SOCKET_ROOMS.ANALYSTS).emit(SOCKET_EVENTS.CASE_CREATED, caseDoc);
  } catch (err) {
    console.error('[SocketService] emitCaseCreated error:', err.message);
  }
};

/**
 * Emit a case updated event.
 * @param {Object} caseDoc
 */
const emitCaseUpdated = (caseDoc) => {
  try {
    const io = getIO();
    io.to(SOCKET_ROOMS.ANALYSTS).emit(SOCKET_EVENTS.CASE_UPDATED, caseDoc);
  } catch (err) {
    console.error('[SocketService] emitCaseUpdated error:', err.message);
  }
};

module.exports = {
  registerIO,
  getIO,
  emitFraudAlert,
  emitTransactionUpdate,
  emitCaseCreated,
  emitCaseUpdated,
};
