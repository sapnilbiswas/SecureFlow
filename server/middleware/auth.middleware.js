const passport = require('passport');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const User = require('../models/User.model');

// ─── Passport JWT Strategy ────────────────
const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET || 'fallback_secret_change_in_production',
  issuer: 'secureflow-api',
  audience: 'secureflow-client',
};

passport.use(
  new JwtStrategy(jwtOptions, async (payload, done) => {
    try {
      const user = await User.findById(payload.sub).select('-passwordHash -refreshToken');
      if (!user || !user.isActive) {
        return done(null, false, { message: 'User not found or inactive' });
      }
      return done(null, user);
    } catch (err) {
      return done(err, false);
    }
  })
);

// ─── Auth Middleware ──────────────────────
/**
 * Require a valid JWT access token.
 */
const authenticate = passport.authenticate('jwt', { session: false });

/**
 * Role-based authorization middleware factory.
 * @param {...string} roles - Allowed roles
 * @returns {import('express').RequestHandler}
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }

    next();
  };
};

/**
 * Extract optional user from JWT without failing if absent.
 */
const optionalAuth = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user) => {
    if (user) req.user = user;
    next();
  })(req, res, next);
};

module.exports = { authenticate, authorize, optionalAuth };
