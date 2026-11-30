// server/controllers/classroomController.js
// Unit II & III: Classroom Management & Multiplayer Cohort Administration
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

class ClassroomController {
  static async create(req, res, next) {
    try {
      const { name, code, description } = req.body;
      const teacherId = req.user.id;

      const upperCode = code.toUpperCase().trim();

      // Check unique code
      const existing = await prisma.classroom.findUnique({
        where: { code: upperCode }
      });

      if (existing) {
        throw new AppError(`Classroom PIN '${upperCode}' is already in use. Please pick another code.`, 409);
      }

      const classroom = await prisma.$transaction(async (tx) => {
        const created = await tx.classroom.create({
          data: {
            name,
            code: upperCode,
            description,
            teacherId
          }
        });
        await tx.auditLog.create({
          data: {
            userId: teacherId,
            action: 'CLASSROOM_CREATED',
            details: JSON.stringify({ classroomId: created.id, code: upperCode }),
            ipAddress: req.ip
          }
        });
        return created;
      });

      res.status(201).json({
        success: true,
        message: 'Classroom created successfully.',
        classroom
      });
    } catch (err) {
      next(err);
    }
  }

  static async join(req, res, next) {
    try {
      const { code } = req.body;
      const studentId = req.user.id;
      const upperCode = code.toUpperCase().trim();

      const classroom = await prisma.classroom.findUnique({
        where: { code: upperCode }
      });

      if (!classroom) {
        throw new AppError(`Classroom with PIN '${upperCode}' was not found.`, 404);
      }

      let newlyEnrolled = false;
      try {
        await prisma.$transaction(async (tx) => {
          const existingMember = await tx.classroomStudent.findUnique({
            where: { classroomId_studentId: { classroomId: classroom.id, studentId } }
          });
          if (!existingMember) {
            newlyEnrolled = true;
            await tx.classroomStudent.create({
              data: { classroomId: classroom.id, studentId }
            });
            await tx.auditLog.create({
              data: {
                userId: studentId,
                action: 'CLASSROOM_JOINED',
                details: JSON.stringify({ classroomId: classroom.id, code: upperCode }),
                ipAddress: req.ip
              }
            });
          }
        });
      } catch (err) {
        if (err && err.code === 'P2002') {
          newlyEnrolled = false;
        } else {
          throw err;
        }
      }

      res.status(200).json({
        success: true,
        message: newlyEnrolled
          ? `Successfully enrolled in ${classroom.name}!`
          : 'You are already enrolled in this classroom.',
        classroom
      });
    } catch (err) {
      next(err);
    }
  }

  static async getMyClassrooms(req, res, next) {
    try {
      const userId = req.user.id;
      const isTeacher = req.user.role === 'TEACHER' || req.user.role === 'ADMIN';

      if (isTeacher) {
        const classrooms = await prisma.classroom.findMany({
          where: { teacherId: userId },
          include: {
            _count: { select: { students: true, challenges: true } }
          },
          orderBy: { createdAt: 'desc' }
        });
        return res.status(200).json({ success: true, classrooms });
      }

      // Student memberships
      const memberships = await prisma.classroomStudent.findMany({
        where: { studentId: userId },
        include: {
          classroom: {
            include: {
              teacher: { select: { fullName: true, email: true } },
              _count: { select: { students: true } }
            }
          }
        }
      });

      res.status(200).json({
        success: true,
        classrooms: memberships.map((m) => m.classroom)
      });
    } catch (err) {
      next(err);
    }
  }

  static async getDetails(req, res, next) {
    try {
      const { id } = req.params;

      const classroom = await prisma.classroom.findUnique({
        where: { id },
        include: {
          teacher: { select: { id: true, fullName: true, email: true } },
          students: {
            include: {
              student: {
                select: {
                  id: true,
                  username: true,
                  fullName: true,
                  waterConservationScore: true,
                  level: true,
                  totalXp: true
                }
              }
            }
          },
          challenges: true
        }
      });

      if (!classroom) {
        throw new AppError('Classroom not found.', 404);
      }

      const isOwner = classroom.teacherId === req.user.id;
      const isAdmin = req.user.role === 'ADMIN';
      const isEnrolled = classroom.students.some((s) => s.student.id === req.user.id);
      if (!isOwner && !isAdmin && !isEnrolled) {
        throw new AppError('Forbidden: You do not have permission to view this classroom roster.', 403);
      }

      res.status(200).json({
        success: true,
        classroom
      });
    } catch (err) {
      next(err);
    }
  }

  static async createChallenge(req, res, next) {
    try {
      const { classroomId, title, scenarioId, targetSustainabilityScore, maxBudget } = req.body;

      const classroom = await prisma.classroom.findUnique({
        where: { id: classroomId }
      });

      if (!classroom) {
        throw new AppError('Classroom not found.', 404);
      }

      if (classroom.teacherId !== req.user.id && req.user.role !== 'ADMIN') {
        throw new AppError('Only the classroom teacher can assign challenges.', 403);
      }

      const challenge = await prisma.classroomChallenge.create({
        data: {
          classroomId,
          title,
          scenarioId: scenarioId || 'sunderpur-village',
          targetSustainabilityScore: targetSustainabilityScore || 80,
          maxBudget: maxBudget || 50000,
          status: 'ACTIVE'
        }
      });

      res.status(201).json({
        success: true,
        message: 'Classroom challenge published.',
        challenge
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ClassroomController;

