const User = require('../models/User.model');
const AuditLog = require('../models/AuditLog.model');
const { createUserSchema, updateUserSchema } = require('@secureflow/shared/validators');

// ─── GET /api/users ───────────────────────
const getUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    if (req.query.search) {
      filter.$or = [
        { email: { $regex: req.query.search, $options: 'i' } },
        { fullName: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error('[UserController] getUsers error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET /api/users/:id ───────────────────
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    console.error('[UserController] getUserById error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── POST /api/users (admin only) ────────
const createUser = async (req, res) => {
  try {
    const { error, value } = createUserSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    const existing = await User.findOne({ email: value.email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    const user = new User({ email: value.email, fullName: value.fullName, role: value.role });
    await user.setPassword(value.password);
    await user.save();

    await AuditLog.log({
      userId: req.user._id,
      action: 'CREATE',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { createdEmail: user.email, role: user.role },
    });

    res.status(201).json({ success: true, message: 'User created', data: user.toJSON() });
  } catch (err) {
    console.error('[UserController] createUser error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── PATCH /api/users/:id ─────────────────
const updateUser = async (req, res) => {
  try {
    const { error, value } = updateUserSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: error.details.map((d) => d.message).join('; '),
      });
    }

    // Non-admins can only update themselves
    if (req.user.role !== 'admin' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden: insufficient permissions' });
    }

    const user = await User.findById(req.params.id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (value.fullName) user.fullName = value.fullName;
    if (value.role && req.user.role === 'admin') user.role = value.role;
    if (value.isActive !== undefined && req.user.role === 'admin') user.isActive = value.isActive;
    if (value.password) await user.setPassword(value.password);

    await user.save();

    await AuditLog.log({
      userId: req.user._id,
      action: 'UPDATE',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ success: true, message: 'User updated', data: user.toJSON() });
  } catch (err) {
    console.error('[UserController] updateUser error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── DELETE /api/users/:id (soft delete) ─
const deleteUser = async (req, res) => {
  try {
    // Prevent self-deletion
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: false, refreshToken: null } },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await AuditLog.log({
      userId: req.user._id,
      action: 'DEACTIVATE',
      resource: 'User',
      resourceId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { deactivatedEmail: user.email },
    });

    res.json({ success: true, message: 'User deactivated', data: user.toJSON() });
  } catch (err) {
    console.error('[UserController] deleteUser error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = { getUsers, getUserById, createUser, updateUser, deleteUser };
