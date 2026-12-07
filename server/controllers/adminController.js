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

const POSTGRES_TABLE_SPECS = {
  User: {
    description: 'Registered user accounts, bcrypt password hashes (redacted in API), roles, XP, & conservation scores',
    redactedFields: ['password'],
    query: (skip, take) =>
      Promise.all([
        prisma.user.count(),
        prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take,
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
            createdAt: true,
            updatedAt: true
          }
        })
      ])
  },
  UserProfile: {
    description: '1:1 relational hydrological profile preferences linked to User.id',
    query: (skip, take) =>
      Promise.all([
        prisma.userProfile.count(),
        prisma.userProfile.findMany({ orderBy: { updatedAt: 'desc' }, skip, take })
      ])
  },
  RefreshToken: {
    description: '14-day refresh sessions stored as SHA-256 hashes (preview-only for security) with revocation flags',
    redactedFields: ['tokenHash'],
    query: async (skip, take) => {
      const [total, raw] = await Promise.all([
        prisma.refreshToken.count(),
        prisma.refreshToken.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take,
          select: { id: true, userId: true, tokenHash: true, isRevoked: true, expiresAt: true, createdAt: true }
        })
      ]);
      const rows = raw.map(({ tokenHash, ...rest }) => ({
        ...rest,
        tokenHashPreview: tokenHash ? `${tokenHash.slice(0, 12)}... (SHA-256)` : null
      }));
      return [total, rows];
    }
  },
  AuditLog: {
    description: 'Security & domain activity ledger (USER_REGISTER, USER_LOGIN, SIMULATION_STARTED, ADMIN edits)',
    query: (skip, take) =>
      Promise.all([
        prisma.auditLog.count(),
        prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  GameSession: {
    description: 'Phaser 2.5D Simulator sessions with OCC version tracking, water table depth, TDS, SOE, & score',
    query: (skip, take) =>
      Promise.all([
        prisma.gameSession.count(),
        prisma.gameSession.findMany({
          orderBy: { updatedAt: 'desc' },
          skip,
          take,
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
            budget: true,
            status: true,
            version: true,
            updatedAt: true
          }
        })
      ])
  },
  SimulationTurn: {
    description: 'Normalized 1:N turn-by-turn simulation records linked to GameSession.id',
    query: (skip, take) =>
      Promise.all([
        prisma.simulationTurn.count(),
        prisma.simulationTurn.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  DropByDropProgress: {
    description: 'Drop by Drop Soil Carver per-level stars, drops saved, and purified plumes',
    query: (skip, take) =>
      Promise.all([
        prisma.dropByDropProgress.count(),
        prisma.dropByDropProgress.findMany({ orderBy: { updatedAt: 'desc' }, skip, take })
      ])
  },
  SanctuaryRun: {
    description: 'PRANA: Living Oasis arcade scores, waves cleared, peak combos, and sanctuary awakenings',
    query: (skip, take) =>
      Promise.all([
        prisma.sanctuaryRun.count(),
        prisma.sanctuaryRun.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  Quiz: {
    description: 'Quiz Arena assessments grouped by topic and difficulty',
    query: (skip, take) =>
      Promise.all([prisma.quiz.count(), prisma.quiz.findMany({ orderBy: { createdAt: 'desc' }, skip, take })])
  },
  QuizQuestion: {
    description: 'Individual quiz questions linked via quizId FK',
    query: (skip, take) => Promise.all([prisma.quizQuestion.count(), prisma.quizQuestion.findMany({ skip, take })])
  },
  QuizAttempt: {
    description: 'Submitted student quiz scores, pass status, and recorded answers',
    query: (skip, take) =>
      Promise.all([
        prisma.quizAttempt.count(),
        prisma.quizAttempt.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  Achievement: {
    description: 'Catalog of unlockable conservation badges and XP rewards',
    query: (skip, take) =>
      Promise.all([prisma.achievement.count(), prisma.achievement.findMany({ orderBy: { createdAt: 'asc' }, skip, take })])
  },
  UserAchievement: {
    description: 'M:N join table recording unlocked badges per user with timestamps',
    query: (skip, take) =>
      Promise.all([
        prisma.userAchievement.count(),
        prisma.userAchievement.findMany({ orderBy: { unlockedAt: 'desc' }, skip, take })
      ])
  },
  XPTransaction: {
    description: 'Immutable XP audit ledger preventing duplicate farming across quizzes, games, & challenges',
    query: (skip, take) =>
      Promise.all([
        prisma.xPTransaction.count(),
        prisma.xPTransaction.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  Classroom: {
    description: 'Teacher-created classroom cohorts identified by unique join PIN codes',
    query: (skip, take) =>
      Promise.all([
        prisma.classroom.count(),
        prisma.classroom.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  ClassroomStudent: {
    description: 'M:N enrollment join table connecting Classroom and student User records',
    query: (skip, take) =>
      Promise.all([
        prisma.classroomStudent.count(),
        prisma.classroomStudent.findMany({ orderBy: { joinedAt: 'desc' }, skip, take })
      ])
  },
  ClassroomChallenge: {
    description: 'Scenario challenges assigned by teachers to classroom cohorts',
    query: (skip, take) =>
      Promise.all([
        prisma.classroomChallenge.count(),
        prisma.classroomChallenge.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  ConservationPledge: {
    description: 'Real-world student conservation pledges awaiting or verified by Teachers (with OCC version)',
    query: (skip, take) =>
      Promise.all([
        prisma.conservationPledge.count(),
        prisma.conservationPledge.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  DetectiveAttempt: {
    description: 'Hydro-Lab Contamination Detective diagnoses and scores per student',
    query: (skip, take) =>
      Promise.all([
        prisma.detectiveAttempt.count(),
        prisma.detectiveAttempt.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  KnowledgeDiscovery: {
    description: 'Unlocked Hydro-Journal Knowledge Cards per user (Easter eggs, missions, lab)',
    query: (skip, take) =>
      Promise.all([
        prisma.knowledgeDiscovery.count(),
        prisma.knowledgeDiscovery.findMany({ orderBy: { unlockedAt: 'desc' }, skip, take })
      ])
  },
  LearningAssessment: {
    description: 'Pre/Post 4-dimension learning impact assessments measuring knowledge gain',
    query: (skip, take) =>
      Promise.all([
        prisma.learningAssessment.count(),
        prisma.learningAssessment.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  Challenge: {
    description: 'Daily and weekly database-verified groundwater conservation challenges',
    query: (skip, take) =>
      Promise.all([
        prisma.challenge.count(),
        prisma.challenge.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  },
  ChallengeParticipation: {
    description: 'Student participation & verified completion tracking for Daily/Weekly challenges',
    query: (skip, take) =>
      Promise.all([
        prisma.challengeParticipation.count(),
        prisma.challengeParticipation.findMany({ orderBy: { joinedAt: 'desc' }, skip, take })
      ])
  },
  Notification: {
    description: 'User alerts for achievements, depletion alarms, and teacher pledge verifications',
    query: (skip, take) =>
      Promise.all([
        prisma.notification.count(),
        prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, skip, take })
      ])
  }
};

const MONGO_COLLECTION_SPECS = {
  AquiferTelemetry: {
    description: 'Turn-by-turn piezometer telemetry, Darcy gradient, TDS, EC, fluoride, nitrate & stressCategory',
    query: async (skip, take) => {
      if (isMongoConnected()) {
        const [total, docs] = await Promise.all([
          AquiferTelemetry.countDocuments(),
          AquiferTelemetry.find().sort({ createdAt: -1 }).skip(skip).limit(take)
        ]);
        return [total, docs.map((d) => d.toObject({ virtuals: true }))];
      }
      const sorted = [...inMemoryStore.telemetries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return [sorted.length, sorted.slice(skip, skip + take)];
    }
  },
  WaterAudit: {
    description: 'BIS 1172 rooftop rainwater harvesting campus audits & Mongoose virtual yields',
    query: async (skip, take) => {
      if (isMongoConnected()) {
        const [total, docs] = await Promise.all([
          WaterAudit.countDocuments(),
          WaterAudit.find().sort({ createdAt: -1 }).skip(skip).limit(take)
        ]);
        return [total, docs.map((d) => d.toObject({ virtuals: true }))];
      }
      const sorted = [...inMemoryStore.audits].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return [sorted.length, sorted.slice(skip, skip + take)];
    }
  },
  ScenarioDocument: {
    description: 'Community and teacher-authored custom scenarios with nested event arrays',
    query: async (skip, take) => {
      if (isMongoConnected()) {
        const [total, docs] = await Promise.all([
          ScenarioDocument.countDocuments(),
          ScenarioDocument.find().sort({ createdAt: -1 }).skip(skip).limit(take).lean()
        ]);
        return [total, docs];
      }
      const sorted = [...inMemoryStore.scenarios].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return [sorted.length, sorted.slice(skip, skip + take)];
    }
  },
  KnowledgeCard: {
    description: 'Educational Hydro-Journal scientific reference cards synced across MongoDB Atlas',
    query: async (skip, take) => {
      if (isMongoConnected()) {
        const [total, docs] = await Promise.all([
          KnowledgeCard.countDocuments(),
          KnowledgeCard.find().sort({ code: 1 }).skip(skip).limit(take).lean()
        ]);
        return [total, docs];
      }
      return [inMemoryStore.knowledgeCards.length, inMemoryStore.knowledgeCards.slice(skip, skip + take)];
    }
  }
};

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

  /**
   * Live Admin Database Explorer (Works over HTTPS 443 even behind restricted Wi-Fi)
   */
  static async listInspectableTables(req, res, next) {
    try {
      const relationalProvider =
        detectProviderFromUrl(process.env.DATABASE_URL) || detectPrismaProviderInSchema() || 'postgresql';
      const mongoStatus = getMongoStatus();

      const pgEntries = await Promise.all(
        Object.entries(POSTGRES_TABLE_SPECS).map(async ([name, spec]) => {
          const [count] = await spec.query(0, 0);
          return {
            name,
            store: 'RELATIONAL',
            engine: relationalProvider === 'sqlite' ? 'SQLite (Prisma)' : 'PostgreSQL (Prisma)',
            count,
            description: spec.description,
            redactedFields: spec.redactedFields || []
          };
        })
      );

      const mongoEntries = await Promise.all(
        Object.entries(MONGO_COLLECTION_SPECS).map(async ([name, spec]) => {
          const [count] = await spec.query(0, 0);
          return {
            name,
            store: 'DOCUMENT',
            engine: mongoStatus.mode,
            count,
            description: spec.description,
            redactedFields: []
          };
        })
      );

      res.status(200).json({
        success: true,
        relationalProvider,
        documentStoreMode: mongoStatus.mode,
        tables: [...pgEntries, ...mongoEntries]
      });
    } catch (err) {
      next(err);
    }
  }

  static async inspectTable(req, res, next) {
    try {
      const { tableName } = req.params;
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
      const skip = (page - 1) * limit;

      const pgSpec = POSTGRES_TABLE_SPECS[tableName];
      const mongoSpec = MONGO_COLLECTION_SPECS[tableName];

      if (!pgSpec && !mongoSpec) {
        throw new AppError(`Database table or collection '${tableName}' was not found.`, 404);
      }

      const relationalProvider =
        detectProviderFromUrl(process.env.DATABASE_URL) || detectPrismaProviderInSchema() || 'postgresql';
      const mongoStatus = getMongoStatus();

      const [total, rows] = pgSpec ? await pgSpec.query(skip, limit) : await mongoSpec.query(skip, limit);

      res.status(200).json({
        success: true,
        tableName,
        store: pgSpec ? 'RELATIONAL' : 'DOCUMENT',
        engine: pgSpec
          ? relationalProvider === 'sqlite'
            ? 'SQLite (Prisma)'
            : 'PostgreSQL (Prisma)'
          : mongoStatus.mode,
        description: (pgSpec || mongoSpec).description,
        redactedFields: pgSpec?.redactedFields || [],
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
        total,
        rows
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AdminController;
