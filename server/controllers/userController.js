const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { ROLES } = require('../config/constants');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

// GET /api/users (admin) - supports ?search=&role=&isActive=&page=&limit=
const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: users, pagination: buildPaginationMeta(total, page, limit) });
});

// GET /api/users/:id (admin, or the user themself)
const getUser = asyncHandler(async (req, res) => {
  const isSelf = req.user._id.equals(req.params.id);
  if (req.user.role !== ROLES.ADMIN && !isSelf) throw new AppError('You can only view your own profile', 403);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, data: { user } });
});

// PATCH /api/users/:id
//  - admin: name, role, isActive of OTHER users
//  - anyone: own name and own password (needs currentPassword)
const updateUser = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === ROLES.ADMIN;
  const isSelf = req.user._id.equals(req.params.id);
  if (!isAdmin && !isSelf) throw new AppError('You can only update your own profile', 403);

  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw new AppError('User not found', 404);

  const { name, role, isActive, password, currentPassword } = req.body;

  if (role !== undefined || isActive !== undefined) {
    if (!isAdmin) throw new AppError('Only an admin can change role or active status', 403);
    if (isSelf) throw new AppError('You cannot change your own role or active status', 400);
    if (role !== undefined) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
  }

  if (password !== undefined) {
    if (!isSelf) throw new AppError('Only the account owner can change the password', 403);
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new AppError('Current password is incorrect', 400);
    }
    user.password = password;
  }

  if (name !== undefined) user.name = name;

  await user.save();
  res.json({ success: true, message: 'User updated', data: { user } });
});

// DELETE /api/users/:id (admin) - soft delete: deactivates so incident history stays intact.
const deactivateUser = asyncHandler(async (req, res) => {
  if (req.user._id.equals(req.params.id)) throw new AppError('You cannot deactivate your own account', 400);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);

  user.isActive = false;
  await user.save();
  res.json({ success: true, message: 'User deactivated', data: { user } });
});

module.exports = { listUsers, getUser, updateUser, deactivateUser };
