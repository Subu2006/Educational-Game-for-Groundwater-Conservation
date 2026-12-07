// server/controllers/authController.js
// Unit II & III: Express Controller for Authentication, HTTP-only Cookies, Sessions & User Profiles
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

const ACCESS_SECRET = () => process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222';
const REFRESH_SECRET = () => process.env.JWT_REFRESH_SECRET || `${ACCESS_SECRET()}_refresh_rotator`;

function hashTokenSha256(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      username: user.username
    },
    ACCESS_SECRET(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    {
      id: user.id,
      jti: crypto.randomUUID(),
      type: 'refresh'
    },
    REFRESH_SECRET(),
    { expiresIn: '14d' }
  );
}

function isHttpsRequest(req) {
  if (req.secure) return true;
  const forwardedProto = typeof req.get === 'function' ? req.get('x-forwarded-proto') : null;
  if (!forwardedProto) return false;
  return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
}

function setSessionAuth(req, res, user, token, refreshToken = null) {
  if (req.session) {
    req.session.userId = user.id;
    req.session.role = user.role;
  }
  const secureCookie = isHttpsRequest(req);
  res.cookie('aquaflow_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  if (refreshToken) {
    res.cookie('aquaflow_refresh', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookie,
      path: '/api/v1/auth',
      maxAge: 14 * 24 * 60 * 60 * 1000
    });
  }
}

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, username, password, fullName, role = 'STUDENT', avatar } = req.body;
      // Prevent public self-registration as ADMIN for zero-trust security
      const safeRole = role === 'TEACHER' ? 'TEACHER' : 'STUDENT';

      const existingUser = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] }
      });

      if (existingUser) {
        if (existingUser.email === email) {
          throw new AppError('An account with this email address already exists.', 409);
        }
        throw new AppError('Username is already taken. Please choose another username.', 409);
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email,
            username,
            password: hashedPassword,
            fullName,
            role: safeRole,
            avatar: avatar || 'droplet-blue',
            waterConservationScore: 50,
            totalXp: 0,
            level: 1,
            guardianCoins: 100,
            profile: {
              create: {}
            }
          },
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            role: true,
            avatar: true,
            waterConservationScore: true,
            totalXp: true,
            level: true,
            guardianCoins: true,
            createdAt: true,
            profile: true
          }
        });

        await tx.auditLog.create({
          data: {
            userId: created.id,
            action: 'USER_REGISTER',
            details: JSON.stringify({ role: created.role, username: created.username }),
            ipAddress: req.ip
          }
        });

        return created;
      });

      const token = generateToken(user);
      const refreshToken = generateRefreshToken(user);
      await prisma.refreshToken.create({
        data: {
          tokenHash: hashTokenSha256(refreshToken),
          userId: user.id,
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        }
      });
      setSessionAuth(req, res, user, token, refreshToken);

      res.status(201).json({
        success: true,
        message: 'Account registered successfully. Welcome to AquaQuest!',
        token,
        refreshToken,
        user
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { emailOrUsername, password } = req.body;

      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: emailOrUsername }, { username: emailOrUsername }]
        }
      });

      if (!user) {
        throw new AppError('Invalid credentials. User not found.', 401);
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        throw new AppError('Invalid credentials. Password incorrect.', 401);
      }

      const token = generateToken(user);
      const refreshToken = generateRefreshToken(user);
      await prisma.$transaction(async (tx) => {
        await tx.refreshToken.create({
          data: {
            tokenHash: hashTokenSha256(refreshToken),
            userId: user.id,
            expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          }
        });
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: 'USER_LOGIN',
            details: JSON.stringify({ ip: req.ip }),
            ipAddress: req.ip
          }
        });
      });
      setSessionAuth(req, res, user, token, refreshToken);

      const userProfile = {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        avatar: user.avatar,
        waterConservationScore: user.waterConservationScore,
        totalXp: user.totalXp,
        level: user.level,
        guardianCoins: user.guardianCoins,
        createdAt: user.createdAt
      };

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        token,
        refreshToken,
        user: userProfile
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/auth/refresh — Refresh Token Rotation with Reuse Replay Protection
   */
  static async refresh(req, res, next) {
    try {
      const rawRefresh = req.cookies?.aquaflow_refresh || req.body?.refreshToken;
      if (!rawRefresh) {
        throw new AppError('Refresh token missing.', 401);
      }

      let decoded;
      try {
        decoded = jwt.verify(rawRefresh, REFRESH_SECRET());
      } catch (e) {
        throw new AppError('Invalid or expired refresh token.', 401);
      }

      const tokenHash = hashTokenSha256(rawRefresh);
      const stored = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true }
      });

      if (!stored || stored.expiresAt < new Date()) {
        throw new AppError('Refresh token expired or unknown.', 401);
      }

      // Replay-attack detection: revoked token reused -> lock down all user sessions immediately
      if (stored.isRevoked) {
        await prisma.$transaction(async (tx) => {
          await tx.refreshToken.updateMany({ where: { userId: stored.userId }, data: { isRevoked: true } });
          await tx.auditLog.create({
            data: {
              userId: stored.userId,
              action: 'SECURITY_REFRESH_TOKEN_REUSE_BLOCKED',
              details: JSON.stringify({ decodedId: decoded.id }),
              ipAddress: req.ip
            }
          });
        });
        throw new AppError('Refresh token reuse detected. All sessions revoked for security.', 401);
      }

      const newAccessToken = generateToken(stored.user);
      const newRefreshToken = generateRefreshToken(stored.user);

      await prisma.$transaction(async (tx) => {
        await tx.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } });
        await tx.refreshToken.create({
          data: {
            tokenHash: hashTokenSha256(newRefreshToken),
            userId: stored.userId,
            expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
          }
        });
      });

      setSessionAuth(req, res, stored.user, newAccessToken, newRefreshToken);

      res.status(200).json({
        success: true,
        message: 'Session tokens rotated securely.',
        token: newAccessToken,
        refreshToken: newRefreshToken
      });
    } catch (err) {
      next(err);
    }
  }

  static async logout(req, res) {
    const rawRefresh = req.cookies?.aquaflow_refresh || req.body?.refreshToken;
    if (rawRefresh) {
      await prisma.refreshToken
        .updateMany({ where: { tokenHash: hashTokenSha256(rawRefresh) }, data: { isRevoked: true } })
        .catch(() => {});
    }
    if (req.user?.id) {
      await prisma.refreshToken
        .updateMany({ where: { userId: req.user.id, isRevoked: false }, data: { isRevoked: true } })
        .catch(() => {});
    }
    const secureCookie = isHttpsRequest(req);
    res.clearCookie('aquaflow_token', { httpOnly: true, sameSite: 'lax', secure: secureCookie });
    res.clearCookie('aquaflow_refresh', { path: '/api/v1/auth', httpOnly: true, sameSite: 'lax', secure: secureCookie });
    if (req.session) {
      req.session.destroy(() => {});
    }
    res.status(200).json({
      success: true,
      message: 'Logged out cleanly.'
    });
  }

  static async getMe(req, res, next) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          username: true,
          fullName: true,
          role: true,
          avatar: true,
          waterConservationScore: true,
          totalXp: true,
          level: true,
          guardianCoins: true,
          createdAt: true,
          profile: true,
          achievements: {
            include: { achievement: true }
          },
          classroomMemberships: {
            include: { classroom: true }
          }
        }
      });

      if (!user) {
        throw new AppError('User profile not found.', 404);
      }

      res.status(200).json({
        success: true,
        user
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const { fullName, avatar, preferredBasin, district, dailyGoalLiters, soundEnabled, bio } = req.body;

      const updated = await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: req.user.id },
          data: {
            ...(fullName && { fullName }),
            ...(avatar && { avatar })
          }
        });

        await tx.userProfile.upsert({
          where: { userId: req.user.id },
          update: {
            ...(preferredBasin !== undefined && { preferredBasin }),
            ...(district !== undefined && { district }),
            ...(dailyGoalLiters !== undefined && { dailyGoalLiters: Number(dailyGoalLiters) }),
            ...(soundEnabled !== undefined && { soundEnabled: Boolean(soundEnabled) }),
            ...(bio !== undefined && { bio })
          },
          create: {
            userId: req.user.id,
            preferredBasin: preferredBasin || 'Sunderpur Alluvial Basin',
            district: district || 'Pune',
            dailyGoalLiters: dailyGoalLiters ? Number(dailyGoalLiters) : 135,
            soundEnabled: soundEnabled !== undefined ? Boolean(soundEnabled) : true,
            bio: bio || null
          }
        });

        await tx.auditLog.create({
          data: {
            userId: req.user.id,
            action: 'PROFILE_UPDATED',
            details: JSON.stringify({ updatedFields: Object.keys(req.body || {}) }),
            ipAddress: req.ip
          }
        });

        return tx.user.findUnique({
          where: { id: req.user.id },
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            role: true,
            avatar: true,
            waterConservationScore: true,
            totalXp: true,
            level: true,
            guardianCoins: true,
            profile: true
          }
        });
      });

      res.status(200).json({
        success: true,
        message: 'Profile & hydrological preferences updated successfully.',
        user: updated
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
