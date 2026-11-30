// server/middleware/auth.js
// Unit III: JWT + HTTP-Only Cookie Authentication Middleware
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.cookies && req.cookies.aquaflow_token) {
    return req.cookies.aquaflow_token;
  }
  return null;
}

async function authenticateJWT(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Access denied. Bearer token or session cookie missing.'
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222'
    );

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        role: true,
        waterConservationScore: true,
        level: true,
        totalXp: true,
        guardianCoins: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User associated with this token no longer exists.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Authentication token has expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      error: 'Invalid authentication token.'
    });
  }
}

async function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222'
    );
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, username: true, fullName: true, role: true }
    });
    if (user) req.user = user;
  } catch (e) {
    // Ignore invalid optional token
  }
  next();
}

module.exports = {
  authenticateJWT,
  optionalAuth
};
