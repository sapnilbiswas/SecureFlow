const morgan = require('morgan');

/**
 * HTTP request logger using Morgan.
 * Uses 'dev' format in development, 'combined' in production.
 */
const httpLogger = morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  skip: (req, res) => {
    // Skip logging health-check routes to reduce noise
    return req.url === '/health' || req.url === '/api/health';
  },
  stream: {
    write: (message) => {
      process.stdout.write(message);
    },
  },
});

module.exports = { httpLogger };
