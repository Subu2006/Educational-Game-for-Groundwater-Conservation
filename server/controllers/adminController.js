// server/controllers/adminController.js
// Unit II, III & V: Platform Governance, User RBAC Admin, Scenario Moderation & Audit Logs
const zlib = require('zlib');
const prisma = require('../config/prisma');
const { ScenarioDocRepository } = require('../models/mongoose/ScenarioDocument');
const { activeRooms } = require('../services/socketService');
const { isMongoConnected, getMongoStatus, inMemoryStore } = require('../config/mongo');
const { AquiferTelemetry } = require('../models/mongoose/AquiferTelemetry');
const { ScenarioDocument } = require('../models/mongoose/ScenarioDocument');
const { WaterAudit } = require('../models/mongoose/WaterAudit');
const { KnowledgeCard } = require('../models/mongoose/KnowledgeCard');
const { detectProviderFromUrl, detectPrismaProviderInSchema } = require('../scripts/syncPrismaProvider');
const { AppError } = require('../middleware/errorHandler');

class AdminController {
  static async getOverview(req, res, next) {
    try {
      const [
        userCount,
        sessionCount,
        simulationTurnCount,
        quizCount,
        classroomCount,
        auditCount,
        pledgeCount,
        sanctuaryRunCount,
        dropByDropCount,
        challengeCount,
        xpTransactionCount
      ] = await Promise.all([
        prisma.user.count(),
        prisma.gameSession.count(),
        prisma.simulationTurn.count(),
        prisma.quiz.count(),
        prisma.classroom.count(),
        prisma.auditLog.count(),
        prisma.conservationPledge.count(),
        prisma.sanctuaryRun.count(),
        prisma.dropByDropProgress.count(),
        prisma.challenge.count(),
        prisma.xPTransaction.count()
      ]);

      const customScenarios = await ScenarioDocRepository.find({}, { page: 1, limit: 50 });

      const mongoStatus = getMongoStatus();
      const relationalProvider =
        detectProviderFromUrl(process.env.DATABASE_URL) || detectPrismaProviderInSchema() || 'unknown';

      res.status(200).json({
        success: true,
        health: {
          relationalDb: 'CONNECTED',
          relationalProvider,
          documentStore: mongoStatus.mode,
          documentStoreDetails: {
            connected: mongoStatus.connected,
            uriConfigured: mongoStatus.uriConfigured,
            fallbackActive: mongoStatus.fallbackActive,
            lastError: mongoStatus.lastError
          },
          activeSocketRooms: activeRooms.size,
          uptimeSeconds: Math.round(process.uptime())
        },
        counts: {
          users: userCount,
          gameSessions: sessionCount,
          simulationTurns: simulationTurnCount,
          quizzes: quizCount,
          classrooms: classroomCount,
          customScenarios: customScenarios.total,
          auditLogs: auditCount,
          conservationPledges: pledgeCount,
          sanctuaryRuns: sanctuaryRunCount,
          dropByDropProgressRows: dropByDropCount,
          challenges: challengeCount,
          xpTransactions: xpTransactionCount
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static async listUsers(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            role: true,
            waterConservationScore: true,
            totalXp: true,
            level: true,
            createdAt: true,
            _count: { select: { gameSessions: true, quizAttempts: true } }
          }
        }),
        prisma.user.count()
      ]);

      res.status(200).json({
        success: true,
        page,
        pages: Math.ceil(total / limit) || 1,
        total,
        users
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateUserRole(req, res, next) {
    try {
      const { id } = req.params;
      const { role } = req.body;
      if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) {
        throw new AppError('Invalid role specified. Must be STUDENT, TEACHER, or ADMIN.', 400);
      }

      if (id === req.user.id && role !== 'ADMIN') {
        throw new AppError('Admins cannot demote their own active administrator account.', 400);
      }

      const updated = await prisma.$transaction(async (tx) => {
        const target = await tx.user.findUnique({ where: { id } });
        if (!target) {
          throw new AppError('Target user not found.', 404);
        }

        const modUser = await tx.user.update({
          where: { id },
          data: { role },
          select: { id: true, email: true, username: true, fullName: true, role: true }
        });

        await tx.auditLog.create({
          data: {
            userId: req.user.id,
            action: 'ADMIN_ROLE_UPDATED',
            details: JSON.stringify({ targetUserId: id, previousRole: target.role, newRole: role }),
            ipAddress: req.ip
          }
        });

        return modUser;
      });

      res.status(200).json({
        success: true,
        message: `Updated ${updated.fullName} role to ${role}.`,
        user: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async listAuditLogs(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 25;
      const skip = (page - 1) * limit;

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          include: { user: { select: { username: true, role: true } } },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.auditLog.count()
      ]);

      res.status(200).json({
        success: true,
        page,
        pages: Math.ceil(total / limit) || 1,
        total,
        logs
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteCustomScenario(req, res, next) {
    try {
      const { id } = req.params;
      const removed = await ScenarioDocRepository.deleteById(id);
      if (!removed) throw new AppError('Custom scenario not found.', 404);

      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          action: 'ADMIN_SCENARIO_DELETED',
          details: JSON.stringify({ scenarioId: id, title: removed.title })
        }
      });

      res.status(200).json({
        success: true,
        message: 'Custom scenario moderated and deleted.'
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Database Security, Backup & Recovery Export (excludes sensitive password hashes)
   */
  static async exportFullDatabaseBackup(req, res, next) {
    try {
      const [
        users,
        userProfiles,
        classrooms,
        gameSessions,
        simulationTurns,
        dropByDropProgress,
        sanctuaryRuns,
        conservationPledges,
        quizzes,
        quizAttempts,
        achievements,
        auditLogs
      ] = await Promise.all([
        prisma.user.findMany({
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            role: true,
            waterConservationScore: true,
            totalXp: true,
            level: true,
            guardianCoins: true,
            createdAt: true
          }
        }),
        prisma.userProfile.findMany(),
        prisma.classroom.findMany({ include: { students: true, challenges: true } }),
        prisma.gameSession.findMany({
          select: {
            id: true,
            userId: true,
            mode: true,
            scenarioId: true,
            season: true,
            currentTurn: true,
            maxTurns: true,
            currentWaterTable: true,
            stageOfExtraction: true,
            waterQualityTds: true,
            sustainabilityScore: true,
            status: true,
            version: true,
            createdAt: true
          }
        }),
        prisma.simulationTurn.findMany(),
        prisma.dropByDropProgress.findMany(),
        prisma.sanctuaryRun.findMany(),
        prisma.conservationPledge.findMany(),
        prisma.quiz.findMany({ include: { questions: true } }),
        prisma.quizAttempt.findMany(),
        prisma.achievement.findMany(),
        prisma.auditLog.findMany({ take: 250, orderBy: { createdAt: 'desc' } })
      ]);

      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          action: 'ADMIN_DB_BACKUP_EXPORTED',
          details: JSON.stringify({ users: users.length, sessions: gameSessions.length }),
          ipAddress: req.ip
        }
      });

      let backupDocumentStore = inMemoryStore;
      if (isMongoConnected()) {
        const [telemetries, scenarios, audits, knowledgeCards] = await Promise.all([
          AquiferTelemetry.find().lean(),
          ScenarioDocument.find().lean(),
          WaterAudit.find().lean(),
          KnowledgeCard.find().lean()
        ]);
        backupDocumentStore = { telemetries, scenarios, audits, knowledgeCards };
      }

      const backupPayload = {
        metadata: {
          platform: 'AquaQuest / AquaFlow INT222',
          backupVersion: '2.0',
          generatedAt: new Date().toISOString(),
          generatedBy: req.user.username,
          note: 'Sanitized relational + document backup (password digests intentionally redacted).'
        },
        relationalTables: {
          users,
          userProfiles,
          classrooms,
          gameSessions,
          simulationTurns,
          dropByDropProgress,
          sanctuaryRuns,
          conservationPledges,
          quizzes,
          quizAttempts,
          achievements,
          auditLogs
        },
        documentStore: backupDocumentStore
      };

      if (req.query.format === 'json') {
        return res.status(200).json({ success: true, backup: backupPayload });
      }

      zlib.gzip(Buffer.from(JSON.stringify(backupPayload, null, 2), 'utf-8'), { level: 9 }, (err, compressed) => {
        if (err) return next(err);
        res.setHeader('Content-Type', 'application/gzip');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="aquaquest-db-backup-${new Date().toISOString().slice(0, 10)}.json.gz"`
        );
        return res.status(200).send(compressed);
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
