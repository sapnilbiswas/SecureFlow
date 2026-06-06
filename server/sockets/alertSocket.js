const { SOCKET_EVENTS, SOCKET_ROOMS } = require('@secureflow/shared/constants');
const { registerIO } = require('../services/socketService');

/**
 * Initialize Socket.IO server with room management and event handlers.
 * @param {import('socket.io').Server} io
 */
const initAlertSocket = (io) => {
  // Register IO instance in the service layer
  registerIO(io);

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // ── Room Join ────────────────────────────
    socket.on(SOCKET_EVENTS.JOIN_ROOM, (room) => {
      const allowedRooms = Object.values(SOCKET_ROOMS);
      if (allowedRooms.includes(room)) {
        socket.join(room);
        console.log(`[Socket.IO] ${socket.id} joined room: ${room}`);
        socket.emit('room:joined', { room, message: `Joined ${room}` });
      } else {
        socket.emit('room:error', { message: `Unknown room: ${room}` });
      }
    });

    // ── Room Leave ───────────────────────────
    socket.on(SOCKET_EVENTS.LEAVE_ROOM, (room) => {
      socket.leave(room);
      console.log(`[Socket.IO] ${socket.id} left room: ${room}`);
    });

    // ── Auto-join fraud-alerts and dashboard on connect ──
    socket.join(SOCKET_ROOMS.FRAUD_ALERTS);
    socket.join(SOCKET_ROOMS.DASHBOARD);

    // ── Ping/Pong heartbeat ──────────────────
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
    });

    // ── Disconnect ───────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id} — reason: ${reason}`);
    });

    // ── Error handling ───────────────────────
    socket.on('error', (err) => {
      console.error(`[Socket.IO] Socket error (${socket.id}):`, err.message);
    });
  });

  io.on('error', (err) => {
    console.error('[Socket.IO] Server error:', err.message);
  });

  console.log('[Socket.IO] Alert socket initialized');
};

module.exports = { initAlertSocket };
