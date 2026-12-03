const User = require('../models/User');
const Note = require('../models/Note');
const { asyncHandler } = require('../utils/helpers');

/**
 * GET /api/admin/users  (admin only)
 */
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: 1 });
  res.json({ count: users.length, users });
});

/**
 * GET /api/admin/stats  (admin only)
 */
exports.stats = asyncHandler(async (req, res) => {
  const [users, notes] = await Promise.all([User.countDocuments(), Note.countDocuments()]);
  res.json({ users, notes });
});
