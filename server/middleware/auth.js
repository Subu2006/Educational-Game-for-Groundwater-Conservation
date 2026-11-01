// server/middleware/auth.js
// Unit III: JWT Authentication and Authorization Middleware
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Access denied. Bearer token missing in authorization header.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222');
    
    // Fetch fresh user record from Prisma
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
        totalXp: true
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

// Optional Auth (for public routes that can personalize if logged in)
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222');
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, username: true, role: true }
    });
    if (user) req.user = user;
  } catch (e) {
    // Ignore invalid token in optional auth
  }
  next();
}

module.exports = {
  authenticateJWT,
  optionalAuth
};
