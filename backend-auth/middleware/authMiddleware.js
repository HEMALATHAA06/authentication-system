// middleware/authMiddleware.js
const { verifyAccessToken } = require('../utils/tokenUtils');
const User = require('../models/User');

const extractTokenFromRequest = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken;
  }
  return null;
};

const authenticate = async (req, res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        req.user = { id: payload.sub, role: payload.role };
        return next();
      } catch (err) {
        // token invalid or expired -> fallthrough to session check
      }
    }

    // Session fallback
    if (req.session && req.session.userId) {
      const user = await User.findById(req.session.userId).select('-passwordHash -refreshToken');
      if (!user) return res.status(401).json({ message: 'Invalid session' });
      req.user = { id: user._id.toString(), role: user.role, username: user.username, email: user.email };
      return next();
    }

    return res.status(401).json({ message: 'Unauthorized' });
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
