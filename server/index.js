require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const passport = require('passport');

const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const { initGemini } = require('./config/gemini');
const { httpLogger } = require('./middleware/logger');
const { generalLimiter } = require('./middleware/rateLimiter');
const { initAlertSocket } = require('./sockets/alertSocket');

// ─── Route imports ────────────────────────
const authRoutes = require('./routes/auth.routes');
const transactionRoutes = require('./routes/transaction.routes');
const caseRoutes = require('./routes/case.routes');
const userRoutes = require('./routes/user.routes');
const aiRoutes = require('./routes/ai.routes');

// ─── Analytics routes (inline for clean structure) ─
const {
  getAnalyticsOverview,
  getAnalyticsTrends,
  getRiskDistribution,
} = require('./controllers/transaction.controller');
const { authenticate } = require('./middleware/auth.middleware');

// ─── App setup ────────────────────────────
const app = express();
const httpServer = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// ─── Socket.IO ────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ─── Core Middleware ─────────────────────
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(passport.initialize());
app.use(httpLogger);
app.use(generalLimiter);

// ─── Health Check ─────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    service: 'SecureFlow API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── API Routes ───────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);

// ─── Analytics Routes ─────────────────────
app.get('/api/analytics/overview', authenticate, getAnalyticsOverview);
app.get('/api/analytics/trends', authenticate, getAnalyticsTrends);
app.get('/api/analytics/risk-distribution', authenticate, getRiskDistribution);

// ─── 404 Handler ──────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ─── Global Error Handler ─────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Express] Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

// ─── Bootstrap & Start ────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect infrastructure
    connectRedis();
    await connectDB();
    initGemini();

    // Initialize Socket.IO handlers
    initAlertSocket(io);

    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`\n🚀 SecureFlow API running on port ${PORT}`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   Client URL:  ${CLIENT_URL}`);
      console.log(`   Health:      http://localhost:${PORT}/health\n`);
    });
  } catch (err) {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  }
};

// ─── Graceful Shutdown ────────────────────
const shutdown = (signal) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  httpServer.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception:', err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection:', reason);
  process.exit(1);
});

startServer();

module.exports = { app, io };
