const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { parseCookies } = require('../utils/helpers');

// Accepts the token from "Authorization: Bearer <token>" OR the "token" cookie
const extractToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return parseCookies(req.headers.cookie).token || null;
};

// Protected-route guard: verifies the JWT and attaches req.user
const verifyToken = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(403).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Make sure the user still exists (e.g. not deleted after token was issued)
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });
    req.user = { id: user.id, username: user.username, email: user.email, role: user.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired, please log in again' : 'Invalid token';
    return res.status(401).json({ message });
  }
};

// Role-based access control: authorize('admin'), authorize('admin', 'user') ...
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: `Access denied: requires role ${roles.join(' or ')}` });
  }
  next();
};

module.exports = { verifyToken, authorize, extractToken };
