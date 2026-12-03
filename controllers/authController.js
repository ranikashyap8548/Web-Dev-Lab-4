const jwt = require('jsonwebtoken');
const User = require('../models/User');
const appEvents = require('../events/appEvents');
const { ApiError, asyncHandler } = require('../utils/helpers');

const signToken = (user) =>
  jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });

/**
 * POST /api/auth/signup  { username, email, password }
 */
exports.signup = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) throw new ApiError(400, 'username, email and password are required');

  // role is never taken from the request body (prevents self-promotion to admin)
  const role = process.env.ADMIN_EMAIL && email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';

  const user = await User.create({ username, email, password, role });
  appEvents.emit('user:registered', user);

  res.status(201).json({ message: 'User registered', id: user.id, username: user.username, email: user.email });
});

/**
 * POST /api/auth/login  { email, password }
 */
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new ApiError(400, 'email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // Same message for both cases so attackers can't discover which emails exist
  if (!user || !(await user.comparePassword(password))) {
    appEvents.emit('auth:failed', { email, reason: 'invalid credentials' });
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user);
  appEvents.emit('user:login', user);

  // Also set an httpOnly cookie so browser clients work without manual headers
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 1000,
  });

  res.json({ message: 'Login successful', token });
});

/**
 * POST /api/auth/logout
 */
exports.logout = (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
};

/**
 * GET /api/auth/me  (protected)
 */
exports.me = (req, res) => {
  res.json({ user: req.user });
};
