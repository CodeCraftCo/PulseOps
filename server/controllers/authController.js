const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../config/constants');
const { setAuthCookie, clearAuthCookie } = require('../utils/token');

// POST /api/auth/register - public sign-up always creates a "developer" (never an admin).
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new AppError('Email is already registered', 409);

  const user = await User.create({ name, email, password, role: ROLES.DEVELOPER });
  res.status(201).json({ success: true, message: 'Registration successful. Please log in.', data: { user } });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for unknown email and wrong password so attackers cannot probe accounts.
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) throw new AppError('Your account has been deactivated. Contact an admin.', 403);

  setAuthCookie(res, user._id);
  res.json({ success: true, message: 'Login successful', data: { user } });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

module.exports = { register, login, me, logout };
