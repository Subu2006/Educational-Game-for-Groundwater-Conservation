// server/controllers/authController.js
// Unit II & III: Express Controller for Authentication & User Profiles
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      username: user.username
    },
    process.env.JWT_SECRET || 'aquaflow_super_secret_jwt_key_2026_awd_int222',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, username, password, fullName, role = 'STUDENT', avatar } = req.body;

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [{ email }, { username }]
        }
      });

      if (existingUser) {
        if (existingUser.email === email) {
          throw new AppError('An account with this email address already exists.', 409);
        }
        throw new AppError('Username is already taken. Please choose another username.', 409);
      }

      // Hash password using bcryptjs
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Create user record in Prisma
      const user = await prisma.user.create({
        data: {
          email,
          username,
          password: hashedPassword,
          fullName,
          role,
          avatar: avatar || 'droplet-blue',
          waterConservationScore: 50,
          totalXp: 0,
          level: 1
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
          createdAt: true
        }
      });

      const token = generateToken(user);

      // Log registration event
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'USER_REGISTER',
          details: JSON.stringify({ role: user.role, username: user.username })
        }
      });

      res.status(201).json({
        success: true,
        message: 'Account registered successfully. Welcome to AquaFlow!',
        token,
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

      // Log login event
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'USER_LOGIN',
          details: JSON.stringify({ ip: req.ip })
        }
      });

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
        createdAt: user.createdAt
      };

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        token,
        user: userProfile
      });
    } catch (err) {
      next(err);
    }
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
          createdAt: true,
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
      const { fullName, avatar } = req.body;
      const updated = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          ...(fullName && { fullName }),
          ...(avatar && { avatar })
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
          level: true
        }
      });

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: updated
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
