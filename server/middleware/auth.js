const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE_NAME } = require('../utils/token');

// protect: requires a valid JWT cookie and an active user. Sets req.user.
const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) throw new AppError('Authentication required. Please log in.', 401);

  const decoded = jwt.verify(token, config.jwtSecret); // throws -> 401 via error handler
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw new AppError('Account not found or deactivated', 401);

  req.user = user;
  next();
});

// authorize('admin'): only the listed roles may continue. Use after protect.
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action', 403));
  }
  return next();
};

module.exports = { protect, authorize };
