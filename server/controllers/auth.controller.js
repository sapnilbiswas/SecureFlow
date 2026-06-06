const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User.model');
const AuditLog = require('../models/AuditLog.model');
const { registerSchema, loginSchema, googleLoginSchema } = require('@secureflow/shared/validators');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'fallback_refresh_secret';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/**
 * Generate JWT access token.
 * @param {Object} user
 * @returns {string}
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN, issuer: 'secureflow-api', audience: 'secureflow-client' }
  );
};

/**
 * Generate refresh token.
 * @returns {string}
 */
const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

// ─── POST /api/auth/register ──────────────
const register = async (req, res) => {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const existingUser = await User.findOne({ email: value.email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const user = new User({ email: value.email, fullName: value.fullName, role: value.role });
    await user.setPassword(value.password);
    await user.save();

    await AuditLog.log({
      userId: user._id,
      action: 'REGISTER',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user: user.toJSON() },
    });
  } catch (err) {
    console.error('[AuthController] register error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/auth/login ─────────────────
const login = async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const user = await User.findOne({ email: value.email }).select('+passwordHash');
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(value.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    // Store refresh token hash
    user.refreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
    user.lastLogin = new Date();
    await user.save();

    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

    await AuditLog.log({
      userId: user._id,
      action: 'LOGIN',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        expiresIn: JWT_EXPIRES_IN,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    console.error('[AuthController] login error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/auth/google ────────────────
const googleLogin = async (req, res) => {
  try {
    const { error, value } = googleLoginSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: value.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(401).json({ success: false, message: 'Invalid Google token' });
    }

    const { email, sub: googleId, name } = payload;

    let user = await User.findOne({ email });

    if (!user) {
      // Create new user
      user = new User({
        email,
        fullName: name || email.split('@')[0],
        role: 'viewer', // default role
        authProvider: 'google',
        googleId,
        isActive: true
      });
      await user.save();
      
      await AuditLog.log({
        userId: user._id,
        action: 'REGISTER_GOOGLE',
        resource: 'User',
        resourceId: user._id.toString(),
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    } else {
      if (!user.isActive) {
        return res.status(401).json({ success: false, message: 'Account is inactive' });
      }
      // Update existing user to include googleId if missing
      if (!user.googleId) {
        user.googleId = googleId;
        user.authProvider = 'google';
        await user.save();
      }
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    user.refreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
    user.lastLogin = new Date();
    await user.save();

    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);

    await AuditLog.log({
      userId: user._id,
      action: 'LOGIN_GOOGLE',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        expiresIn: JWT_EXPIRES_IN,
        user: user.toJSON(),
      },
    });
  } catch (err) {
    console.error('[AuthController] google login error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/auth/refresh ───────────────
const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token not provided' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({ refreshToken: tokenHash });

    if (!user || !user.isActive) {
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken();

    user.refreshToken = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
    await user.save();

    res.cookie('refreshToken', newRefreshToken, COOKIE_OPTIONS);

    res.json({
      success: true,
      data: { accessToken: newAccessToken, expiresIn: JWT_EXPIRES_IN },
    });
  } catch (err) {
    console.error('[AuthController] refresh error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/auth/logout ────────────────
const logout = async (req, res) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } });
      await AuditLog.log({
        userId: req.user._id,
        action: 'LOGOUT',
        resource: 'User',
        resourceId: req.user._id.toString(),
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }
    res.clearCookie('refreshToken', COOKIE_OPTIONS);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    console.error('[AuthController] logout error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/auth/me ─────────────────────
const getMe = async (req, res) => {
  try {
    res.json({ success: true, data: { user: req.user } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = { register, login, googleLogin, refresh, logout, getMe };
