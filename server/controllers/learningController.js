// server/controllers/learningController.js
// Learning Impact System (Pre/Post Assessment), Knowledge Cards, Groundwater Detective Lab, Conservation Pledges & Climate Data
const https = require('https');
const prisma = require('../config/prisma');
const { KnowledgeCardRepository } = require('../models/mongoose/KnowledgeCard');
const { WaterAuditRepository } = require('../models/mongoose/WaterAudit');
const { DETECTIVE_CASES } = require('../data/detectiveCases');
const gameEvents = require('../services/gameEventManager');
const { AppError } = require('../middleware/errorHandler');

const IMPACT_ASSESSMENT_QUESTIONS = [
  {
    id: 'imp-1',
    dimension: 'KNOWLEDGE',
    question: 'What happens to shallow open wells when nearby deep borewells create a Cone of Depression?',
    options: [
      'Shallow wells gain extra pressure',
      'The water table curves downward locally, drying shallow wells within the cone radius',
      'Rainwater stops falling in that village',
      'Salinity drops to zero'
    ],
    correctIndex: 1
  },
  {
    id: 'imp-2',
    dimension: 'APPLICATION',
    question: 'A school has a 400 m² concrete terrace (coeff 0.85) in a city receiving 900 mm annual rain. Annual RWH potential is:',
    options: ['30,600 Liters', '306,000 Liters', '400,000 Liters', '3,060 Liters'],
    correctIndex: 1
  },
  {
    id: 'imp-3',
    dimension: 'DECISION',
    question: 'An industrial cluster shows 1,400 mg/L TDS near dry recharge shafts. What must come FIRST?',
    options: [
      'Pump untreated river floodwater straight down the shaft',
      'Drill deeper drinking borewells right next to the factory',
      'Enforce Zero Liquid Discharge (ZLD) & halt toxic injection before bio-filtration recharge',
      'Add chlorine to dissolve the salts'
    ],
    correctIndex: 2
  },
  {
    id: 'imp-4',
    dimension: 'AWARENESS',
    question: 'Which sector accounts for ~85% of total groundwater extraction in semi-arid regions like India?',
    options: ['Urban car washes', 'Agricultural irrigation', 'Bottled beverage plants', 'Thermal cooling'],
    correctIndex: 1
  }
];

class LearningController {
  // 1. Pre/Post Learning Impact Assessment
  static getImpactQuestions(req, res) {
    res.status(200).json({
      success: true,
      questions: IMPACT_ASSESSMENT_QUESTIONS.map(({ id, dimension, question, options }) => ({
        id,
        dimension,
        question,
        options
      }))
    });
  }

  static async submitImpactAssessment(req, res, next) {
    try {
      const { phase = 'PRE', answers = [] } = req.body;
      const userId = req.user.id;
      const cleanPhase = phase === 'POST' ? 'POST' : 'PRE';

      const scores = { KNOWLEDGE: 0, APPLICATION: 0, DECISION: 0, AWARENESS: 0 };
      IMPACT_ASSESSMENT_QUESTIONS.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) {
          scores[q.dimension] = 100;
        } else {
          scores[q.dimension] = 35; // Partial credit for participation baseline
        }
      });

      const overall = Number(
        ((scores.KNOWLEDGE + scores.APPLICATION + scores.DECISION + scores.AWARENESS) / 4).toFixed(1)
      );

      const record = await prisma.$transaction(async (tx) => {
        const created = await tx.learningAssessment.create({
          data: {
            userId,
            phase: cleanPhase,
            knowledgeScore: scores.KNOWLEDGE,
            applicationScore: scores.APPLICATION,
            decisionScore: scores.DECISION,
            awarenessScore: scores.AWARENESS,
            overallScore: overall,
            answersJson: JSON.stringify(answers)
          }
        });

        await tx.user.update({
          where: { id: userId },
          data: { totalXp: { increment: 40 } }
        });

        await tx.xPTransaction.create({
          data: {
            userId,
            amount: 40,
            reason: `${cleanPhase}-Campaign Impact Assessment Recorded`,
            sourceType: 'ASSESSMENT',
            sourceId: created.id
          }
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'IMPACT_ASSESSMENT_SUBMITTED',
            details: JSON.stringify({ phase: cleanPhase, overallScore: overall }),
            ipAddress: req.ip
          }
        });

        return created;
      });

      res.status(201).json({
        success: true,
        message: `${cleanPhase}-Campaign Impact Assessment recorded (+40 XP).`,
        assessment: record
      });
    } catch (err) {
      next(err);
    }
  }

  // 2. Hydro-Journal Knowledge Cards & Hidden Discoveries
  static async getKnowledgeCards(req, res, next) {
    try {
      const allCards = await KnowledgeCardRepository.listAll();
      let unlockedCodes = [];
      if (req.user) {
        const rows = await prisma.knowledgeDiscovery.findMany({ where: { userId: req.user.id } });
        unlockedCodes = rows.map((r) => r.cardCode);
      }

      res.status(200).json({
        success: true,
        cards: allCards.map((c) => ({
          ...c,
          unlocked: unlockedCodes.includes(c.code)
        }))
      });
    } catch (err) {
      next(err);
    }
  }

  static async unlockKnowledgeCard(req, res, next) {
    try {
      const { cardCode, sourceType = 'EASTER_EGG' } = req.body;
      const userId = req.user.id;
      if (!cardCode) throw new AppError('cardCode is required', 400);

      const newlyUnlocked = await prisma.$transaction(async (tx) => {
        const existing = await tx.knowledgeDiscovery.findUnique({
          where: { userId_cardCode: { userId, cardCode } }
        });
        if (existing) return false;

        await tx.knowledgeDiscovery.create({
          data: { userId, cardCode, sourceType }
        });

        await tx.user.update({
          where: { id: userId },
          data: { totalXp: { increment: 20 } }
        });

        await tx.xPTransaction.upsert({
          where: { userId_sourceType_sourceId: { userId, sourceType: 'CARD', sourceId: cardCode } },
          update: {},
          create: {
            userId,
            amount: 20,
            reason: `Unlocked Hydro-Journal Card: ${cardCode}`,
            sourceType: 'CARD',
            sourceId: cardCode
          }
        });
        return true;
      });

      res.status(200).json({
        success: true,
        cardCode,
        newlyUnlocked,
        message: newlyUnlocked ? 'Knowledge Card unlocked (+20 XP)!' : 'Knowledge Card already in your Hydro-Journal.'
      });
    } catch (err) {
      next(err);
    }
  }

  // 3. Groundwater Detective Lab
  static getDetectiveCases(req, res) {
    // Strip answer keys before sending to frontend
    const sanitized = DETECTIVE_CASES.map(({ correctSource, correctRemediation, explanation, ...rest }) => rest);
    res.status(200).json({ success: true, cases: sanitized });
  }

  static async solveDetectiveCase(req, res, next) {
    try {
      const { caseId, diagnosedSource, remediation } = req.body;
      const found = DETECTIVE_CASES.find((c) => c.id === caseId);
      if (!found) throw new AppError('Detective case not found.', 404);

      const sourceCorrect = diagnosedSource === found.correctSource;
      const remediationCorrect = remediation === found.correctRemediation;
      const isCorrect = sourceCorrect && remediationCorrect;
      const score = (sourceCorrect ? 50 : 0) + (remediationCorrect ? 50 : 0);

      if (req.user) {
        const firstSolve = await prisma.$transaction(async (tx) => {
          const priorSolved = await tx.detectiveAttempt.findFirst({
            where: { userId: req.user.id, caseId, isCorrect: true }
          });

          await tx.detectiveAttempt.create({
            data: {
              userId: req.user.id,
              caseId,
              diagnosedSource,
              remediation,
              isCorrect,
              score
            }
          });

          if (isCorrect && !priorSolved) {
            await tx.user.update({
              where: { id: req.user.id },
              data: { totalXp: { increment: 65 }, waterConservationScore: { increment: 3 } }
            });
            await tx.xPTransaction.upsert({
              where: { userId_sourceType_sourceId: { userId: req.user.id, sourceType: 'DETECTIVE', sourceId: caseId } },
              update: {},
              create: {
                userId: req.user.id,
                amount: 65,
                reason: `Solved Contamination Plume Case: ${found.title}`,
                sourceType: 'DETECTIVE',
                sourceId: caseId
              }
            });
            return true;
          }
          return false;
        });

        if (isCorrect && firstSolve) {
          gameEvents.emit('ACHIEVEMENT_UNLOCKED', {
            userId: req.user.id,
            achievementCode: 'PLUME_HUNTER'
          });
        }
      }

      res.status(200).json({
        success: true,
        isCorrect,
        sourceCorrect,
        remediationCorrect,
        score,
        correctSource: found.correctSource,
        correctRemediation: found.correctRemediation,
        explanation: found.explanation
      });
    } catch (err) {
      next(err);
    }
  }

  // 4. Real-World Conservation Pledges (Distinguishing Self-Reported vs Teacher-Verified)
  static async listPublicAndMyPledges(req, res, next) {
    try {
      const pledges = await prisma.conservationPledge.findMany({
        include: {
          user: { select: { fullName: true, username: true } },
          verifiedBy: { select: { fullName: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 30
      });

      const verifiedTotalLiters = pledges
        .filter((p) => p.status === 'VERIFIED')
        .reduce((acc, p) => acc + (p.estimatedLitersYear || 0), 0);

      res.status(200).json({
        success: true,
        verifiedTotalLiters,
        pledges
      });
    } catch (err) {
      next(err);
    }
  }

  static async createPledge(req, res, next) {
    try {
      const { title, category = 'AUDIT', reflection, estimatedLitersYear = 5000 } = req.body;
      const pledge = await prisma.conservationPledge.create({
        data: {
          userId: req.user.id,
          title,
          category,
          reflection,
          estimatedLitersYear: Math.max(100, Math.min(5000000, Number(estimatedLitersYear) || 5000)),
          status: 'SELF_REPORTED'
        }
      });

      res.status(201).json({
        success: true,
        message: 'Conservation action logged as SELF_REPORTED. A teacher can verify it for community impact credit.',
        pledge
      });
    } catch (err) {
      next(err);
    }
  }

  static async verifyPledge(req, res, next) {
    try {
      const { id } = req.params;
      const { status = 'VERIFIED', verificationNote = 'Verified by instructor.' } = req.body;
      const nextStatus = status === 'VERIFIED' ? 'VERIFIED' : 'SELF_REPORTED';

      const updated = await prisma.$transaction(async (tx) => {
        const existing = await tx.conservationPledge.findUnique({ where: { id } });
        if (!existing) throw new AppError('Conservation pledge not found.', 404);

        const cas = await tx.conservationPledge.updateMany({
          where: { id, version: existing.version },
          data: {
            status: nextStatus,
            verifiedById: req.user.id,
            verificationNote,
            version: { increment: 1 }
          }
        });
        if (cas.count === 0) {
          throw new AppError('Concurrent verification conflict on pledge. Refresh and retry.', 409);
        }

        // Award verification reward strictly once on SELF_REPORTED -> VERIFIED transition
        if (existing.status !== 'VERIFIED' && nextStatus === 'VERIFIED') {
          await tx.user.update({
            where: { id: existing.userId },
            data: { totalXp: { increment: 50 }, waterConservationScore: { increment: 3 } }
          });
          await tx.notification.create({
            data: {
              userId: existing.userId,
              title: 'Real-World Action Verified!',
              message: `Your conservation pledge "${existing.title}" was verified by ${req.user.fullName} (+50 XP).`,
              type: 'VERIFICATION'
            }
          });
          await tx.xPTransaction.upsert({
            where: { userId_sourceType_sourceId: { userId: existing.userId, sourceType: 'PLEDGE', sourceId: id } },
            update: {},
            create: {
              userId: existing.userId,
              amount: 50,
              reason: `Teacher-verified Conservation Action: ${existing.title.slice(0, 60)}`,
              sourceType: 'PLEDGE',
              sourceId: id
            }
          });
        }

        await tx.auditLog.create({
          data: {
            userId: req.user.id,
            action: 'PLEDGE_VERIFICATION_UPDATED',
            details: JSON.stringify({ pledgeId: id, previousStatus: existing.status, newStatus: nextStatus }),
            ipAddress: req.ip
          }
        });

        return tx.conservationPledge.findUnique({ where: { id } });
      });

      res.status(200).json({
        success: true,
        message: 'Conservation action status updated.',
        pledge: updated
      });
    } catch (err) {
      next(err);
    }
  }

  // 5. Notifications
  static async getNotifications(req, res, next) {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 20
      });
      res.status(200).json({ success: true, notifications });
    } catch (err) {
      next(err);
    }
  }

  static async markNotificationsRead(req, res, next) {
    try {
      await prisma.notification.updateMany({
        where: { userId: req.user.id, isRead: false },
        data: { isRead: true }
      });
      res.status(200).json({ success: true });
    } catch (err) {
      next(err);
    }
  }

  // 6. Optional Public Climate Rainfall Helper (Open-Meteo public API with regional fallback)
  static async getRegionalRainfall(req, res) {
    const city = (req.query.city || 'Pune').trim();
    const presets = {
      Pune: { lat: 18.52, lon: 73.85, annualMm: 760, zone: 'Deccan Hard-Rock Basalt' },
      Jaipur: { lat: 26.91, lon: 75.78, annualMm: 540, zone: 'Arid / Semi-Arid Rajasthan' },
      Chennai: { lat: 13.08, lon: 80.27, annualMm: 1380, zone: 'Coastal Alluvial & Crystalline' },
      Delhi: { lat: 28.61, lon: 77.20, annualMm: 790, zone: 'Yamuna Alluvial Plain' },
      Bengaluru: { lat: 12.97, lon: 77.59, annualMm: 970, zone: 'Granitic Gneiss Plateau' }
    };
    const match = presets[city] || presets.Pune;

    // Fetch live recent 30-day rainfall snapshot from Open-Meteo (if network available, 2.5s timeout)
    let liveRecentRainMm = null;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${match.lat}&longitude=${match.lon}&daily=precipitation_sum&past_days=7&forecast_days=1&timezone=auto`;
      liveRecentRainMm = await new Promise((resolve) => {
        const reqHttp = https.get(url, { timeout: 2500 }, (r) => {
          let body = '';
          r.on('data', (c) => (body += c));
          r.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              const sums = parsed?.daily?.precipitation_sum || [];
              const total = sums.reduce((a, b) => a + (Number(b) || 0), 0);
              resolve(Number(total.toFixed(1)));
            } catch (e) {
              resolve(null);
            }
          });
        });
        reqHttp.on('error', () => resolve(null));
        reqHttp.on('timeout', () => {
          reqHttp.destroy();
          resolve(null);
        });
      });
    } catch (e) {
      liveRecentRainMm = null;
    }

    res.status(200).json({
      success: true,
      city,
      ...match,
      livePast7DaysMm: liveRecentRainMm,
      source: liveRecentRainMm !== null ? 'Open-Meteo Public Weather API + CGWB Normals' : 'CGWB Historical Climatology Preset'
    });
  }

  // 7. Drop by Drop Tactile Physics Arcade Completion & Normalized Progress
  static async recordDropByDropCompletion(req, res, next) {
    try {
      const userId = req.user.id;
      const {
        levelId = 1,
        levelName = 'Surya Nagar',
        starsEarned = 3,
        dropsSaved = 0,
        toxicPurified = 0,
        totalStarsCollected = starsEarned
      } = req.body;

      const cleanLevel = Math.max(1, Math.min(10, Number(levelId) || 1));
      const cleanStars = Math.max(1, Math.min(3, Number(starsEarned) || 1));
      const cleanDrops = Math.max(0, Number(dropsSaved) || 0);
      const cleanToxic = Math.max(0, Number(toxicPurified) || 0);

      const txResult = await prisma.$transaction(async (tx) => {
        const existing = await tx.dropByDropProgress.findUnique({
          where: { userId_levelNumber: { userId, levelNumber: cleanLevel } }
        });

        const starDelta = existing ? Math.max(0, cleanStars - existing.bestStars) : cleanStars;
        const xpEarned = existing ? Math.max(10, starDelta * 15) : 20 + cleanStars * 15;

        await tx.dropByDropProgress.upsert({
          where: { userId_levelNumber: { userId, levelNumber: cleanLevel } },
          update: {
            levelName: String(levelName).slice(0, 60),
            bestStars: Math.max(existing?.bestStars || 1, cleanStars),
            bestDropsSaved: Math.max(existing?.bestDropsSaved || 0, cleanDrops),
            toxicPurified: Math.max(existing?.toxicPurified || 0, cleanToxic),
            completionsCount: { increment: 1 }
          },
          create: {
            userId,
            levelNumber: cleanLevel,
            levelName: String(levelName).slice(0, 60),
            bestStars: cleanStars,
            bestDropsSaved: cleanDrops,
            toxicPurified: cleanToxic,
            completionsCount: 1
          }
        });

        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            totalXp: { increment: xpEarned },
            waterConservationScore: { increment: existing ? (starDelta > 0 ? 1 : 0) : cleanStars >= 3 ? 2 : 1 },
            guardianCoins: { increment: existing ? 10 : cleanStars * 15 }
          }
        });

        const newLevel = Math.max(1, Math.floor(updatedUser.totalXp / 200) + 1);
        if (newLevel !== updatedUser.level) {
          await tx.user.update({ where: { id: userId }, data: { level: newLevel } });
        }

        await tx.xPTransaction.create({
          data: {
            userId,
            amount: xpEarned,
            reason: `Drop by Drop Level ${cleanLevel} (${levelName}) - ${cleanStars} Stars`,
            sourceType: 'DROP_BY_DROP',
            sourceId: `${cleanLevel}-${Date.now()}`
          }
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'DROP_BY_DROP_LEVEL_COMPLETE',
            details: JSON.stringify({ levelId: cleanLevel, starsEarned: cleanStars, xpEarned }),
            ipAddress: req.ip
          }
        });

        return { xpEarned, totalXp: updatedUser.totalXp, newLevel };
      });

      // Guarantee FIRST_DROP & ZERO_RUNOFF_MASTER achievements exist & award via EventEmitter
      gameEvents.publish('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'FIRST_DROP' });
      if (cleanLevel >= 5 || Number(totalStarsCollected) >= 12) {
        await prisma.achievement.upsert({
          where: { code: 'ZERO_RUNOFF_MASTER' },
          update: {},
          create: {
            code: 'ZERO_RUNOFF_MASTER',
            title: 'Zero Runoff Master',
            description: 'Carved recharge channels and purified toxic plumes across Drop by Drop levels.',
            badgeIcon: 'Droplets',
            xpReward: 100
          }
        });
        gameEvents.publish('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'ZERO_RUNOFF_MASTER' });
      }

      res.status(200).json({
        success: true,
        message: `Level ${cleanLevel} (${levelName}) recorded with ${cleanStars}/3 Golden Dewdrop Stars (+${txResult.xpEarned} XP)!`,
        xpEarned: txResult.xpEarned,
        totalXp: txResult.totalXp,
        level: txResult.newLevel
      });
    } catch (err) {
      next(err);
    }
  }

  static async getDropByDropProgress(req, res, next) {
    try {
      if (!req.user?.id) {
        return res.status(200).json({ success: true, completedLevels: {}, totalStars: 0 });
      }
      const rows = await prisma.dropByDropProgress.findMany({
        where: { userId: req.user.id },
        orderBy: { levelNumber: 'asc' }
      });

      const completedLevels = {};
      let totalStars = 0;
      rows.forEach((r) => {
        completedLevels[r.levelNumber] = r.bestStars;
        totalStars += r.bestStars;
      });

      res.status(200).json({ success: true, completedLevels, totalStars, records: rows });
    } catch (err) {
      next(err);
    }
  }

  // 8. PRANA: Living Oasis (Aqua Sanctum) Completion, Real-World Impact & Normalized Leaderboard
  static async recordSanctuaryRun(req, res, next) {
    try {
      const userId = req.user.id;
      const {
        mode = 'CAMPAIGN',
        score = 0,
        wavesCleared = 1,
        aquiferHealth = 100,
        peakCombo = 1,
        litersEquivalent = 0,
        sanctuaryAwakened = false
      } = req.body;

      const cleanMode = mode === 'ZEN' ? 'ZEN' : 'CAMPAIGN';
      const cleanScore = Math.max(0, Math.min(9999999, Math.round(Number(score) || 0)));
      const cleanWaves = Math.max(1, Math.min(99, Math.round(Number(wavesCleared) || 1)));
      const cleanHealth = Math.max(0, Math.min(100, Math.round(Number(aquiferHealth) || 0)));
      const cleanLiters = Math.max(0, Math.round(Number(litersEquivalent) || 0));
      const cleanCombo = Math.max(1, Math.round(Number(peakCombo) || 1));
      const isAwakened = Boolean(sanctuaryAwakened);
      const xpEarned = Math.min(220, 30 + cleanWaves * 22 + (isAwakened ? 60 : 0));

      const txResult = await prisma.$transaction(async (tx) => {
        const runRecord = await tx.sanctuaryRun.create({
          data: {
            userId,
            mode: cleanMode,
            score: cleanScore,
            wavesCleared: cleanWaves,
            aquiferHealth: cleanHealth,
            peakCombo: cleanCombo,
            litersEquivalent: cleanLiters,
            sanctuaryAwakened: isAwakened
          }
        });

        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            totalXp: { increment: xpEarned },
            waterConservationScore: { increment: isAwakened ? 3 : 1 },
            guardianCoins: { increment: 25 + cleanWaves * 12 }
          }
        });

        const newLevel = Math.max(1, Math.floor(updatedUser.totalXp / 200) + 1);
        if (newLevel !== updatedUser.level) {
          await tx.user.update({ where: { id: userId }, data: { level: newLevel } });
        }

        await tx.xPTransaction.create({
          data: {
            userId,
            amount: xpEarned,
            reason: `PRANA Living Oasis (${cleanMode}) - ${cleanScore} pts`,
            sourceType: 'SANCTUARY',
            sourceId: runRecord.id
          }
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'AQUA_SANCTUM_RUN',
            details: JSON.stringify({ runId: runRecord.id, mode: cleanMode, score: cleanScore, wavesCleared: cleanWaves }),
            ipAddress: req.ip
          }
        });

        return { runId: runRecord.id, totalXp: updatedUser.totalXp, newLevel };
      });

      if (isAwakened || cleanWaves >= 5) {
        await prisma.achievement.upsert({
          where: { code: 'SANCTUARY_ARCHITECT' },
          update: {},
          create: {
            code: 'SANCTUARY_ARCHITECT',
            title: 'Living Oasis Architect',
            description: 'Awakened the valley aquifer to 100% Sanctuary Resonance in PRANA: Living Oasis.',
            badgeIcon: 'Sparkles',
            xpReward: 175
          }
        });
        gameEvents.publish('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'SANCTUARY_ARCHITECT' });
      }

      res.status(200).json({
        success: true,
        message: `Oasis session saved (${cleanScore.toLocaleString()} pts, +${xpEarned} XP)!`,
        runId: txResult.runId,
        xpEarned,
        totalXp: txResult.totalXp,
        level: txResult.newLevel
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSanctuaryLeaderboard(req, res, next) {
    try {
      const runs = await prisma.sanctuaryRun.findMany({
        include: {
          user: {
            select: { id: true, username: true, fullName: true, level: true }
          }
        },
        orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
        take: 100
      });

      const bestByUser = new Map();
      runs.forEach((r) => {
        if (!bestByUser.has(r.userId)) {
          bestByUser.set(r.userId, {
            id: r.id,
            playerName: r.user?.fullName || r.user?.username || 'Steward',
            username: r.user?.username || 'steward',
            level: r.user?.level || 1,
            mode: r.mode,
            score: r.score,
            wavesCleared: r.wavesCleared,
            peakCombo: r.peakCombo,
            litersEquivalent: r.litersEquivalent,
            sanctuaryAwakened: r.sanctuaryAwakened,
            recordedAt: r.createdAt
          });
        }
      });

      const leaderboard = Array.from(bestByUser.values()).slice(0, 12);
      res.status(200).json({ success: true, leaderboard });
    } catch (err) {
      next(err);
    }
  }

  // 9. Daily & Weekly Community Challenges (Server-Verified from Real DB State)
  static async getChallenges(req, res, next) {
    try {
      const now = new Date();
      const challenges = await prisma.challenge.findMany({
        where: { isActive: true, endDate: { gte: now } },
        orderBy: [{ challengeType: 'asc' }, { endDate: 'asc' }]
      });

      const participationMap = new Map();
      if (req.user?.id) {
        const parts = await prisma.challengeParticipation.findMany({
          where: { userId: req.user.id }
        });
        parts.forEach((p) => participationMap.set(p.challengeId, p));
      }

      const items = challenges.map((c) => {
        const p = participationMap.get(c.id);
        return {
          ...c,
          criteria: JSON.parse(c.criteriaJson || '{}'),
          joined: Boolean(p),
          isCompleted: Boolean(p?.isCompleted),
          completedAt: p?.completedAt || null
        };
      });

      res.status(200).json({ success: true, challenges: items });
    } catch (err) {
      next(err);
    }
  }

  static async joinChallenge(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const challenge = await prisma.challenge.findUnique({ where: { id } });
      if (!challenge || !challenge.isActive || challenge.endDate < new Date()) {
        throw new AppError('Challenge not found or already expired.', 404);
      }

      const participation = await prisma.challengeParticipation.upsert({
        where: { userId_challengeId: { userId, challengeId: id } },
        update: {},
        create: { userId, challengeId: id }
      });

      res.status(200).json({ success: true, message: `Joined challenge: ${challenge.title}`, participation });
    } catch (err) {
      next(err);
    }
  }

  static async verifyAndCompleteChallenge(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const result = await prisma.$transaction(async (tx) => {
        const challenge = await tx.challenge.findUnique({ where: { id } });
        if (!challenge || !challenge.isActive || challenge.endDate < new Date()) {
          throw new AppError('Challenge not found or expired.', 404);
        }

        const existingPart = await tx.challengeParticipation.findUnique({
          where: { userId_challengeId: { userId, challengeId: id } }
        });
        if (existingPart?.isCompleted) {
          throw new AppError('You have already completed and claimed rewards for this challenge.', 409);
        }

        const criteria = JSON.parse(challenge.criteriaJson || '{}');
        let criteriaMet = false;
        let failReason = 'Challenge criteria not yet satisfied in your saved gameplay records.';

        if (Array.isArray(criteria.requirePolicyAny)) {
          const sessions = await tx.gameSession.findMany({
            where: { userId },
            select: { decisionsHistory: true }
          });
          criteriaMet = sessions.some((s) =>
            criteria.requirePolicyAny.some((pol) => (s.decisionsHistory || '').includes(pol))
          );
          if (!criteriaMet && (criteria.allowWaterAudit || challenge.code === 'CH_WEEKLY_WATERSHED')) {
            const auditResult = await WaterAuditRepository.findByUser(userId, { page: 1, limit: 1 });
            if ((auditResult?.total || 0) > 0 || (Array.isArray(auditResult?.items) && auditResult.items.length > 0)) {
              criteriaMet = true;
            }
          }
          if (!criteriaMet) {
            failReason =
              criteria.allowWaterAudit || challenge.code === 'CH_WEEKLY_WATERSHED'
                ? `Play a simulator turn enacting one of (${criteria.requirePolicyAny.join(', ')}) OR submit a Campus Water Audit.`
                : `Play a simulator turn enacting one of: ${criteria.requirePolicyAny.join(', ')}.`;
          }
        } else if (criteria.minSanctuaryWaves) {
          const run = await tx.sanctuaryRun.findFirst({
            where: { userId, wavesCleared: { gte: Number(criteria.minSanctuaryWaves) } }
          });
          criteriaMet = Boolean(run);
          if (!criteriaMet) {
            failReason = `Clear at least Wave ${criteria.minSanctuaryWaves} in PRANA: Living Oasis first.`;
          }
        } else if (criteria.minDropByDropLevels) {
          const count = await tx.dropByDropProgress.count({ where: { userId } });
          criteriaMet = count >= Number(criteria.minDropByDropLevels);
          if (!criteriaMet) {
            failReason = `Complete at least ${criteria.minDropByDropLevels} level(s) in Drop-by-Drop first.`;
          }
        } else {
          criteriaMet = true;
        }

        if (!criteriaMet) {
          return { passed: false, message: failReason };
        }

        const participation = await tx.challengeParticipation.upsert({
          where: { userId_challengeId: { userId, challengeId: id } },
          update: { isCompleted: true, completedAt: new Date() },
          create: { userId, challengeId: id, isCompleted: true, completedAt: new Date() }
        });

        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            totalXp: { increment: challenge.xpReward },
            waterConservationScore: { increment: 2 },
            guardianCoins: { increment: 50 }
          }
        });

        const newLevel = Math.max(1, Math.floor(updatedUser.totalXp / 200) + 1);
        if (newLevel !== updatedUser.level) {
          await tx.user.update({ where: { id: userId }, data: { level: newLevel } });
        }

        await tx.xPTransaction.upsert({
          where: { userId_sourceType_sourceId: { userId, sourceType: 'CHALLENGE', sourceId: challenge.id } },
          update: {},
          create: {
            userId,
            amount: challenge.xpReward,
            reason: `Completed ${challenge.challengeType} Challenge: ${challenge.title}`,
            sourceType: 'CHALLENGE',
            sourceId: challenge.id
          }
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'CHALLENGE_COMPLETED',
            details: JSON.stringify({ challengeId: challenge.id, code: challenge.code, xpReward: challenge.xpReward }),
            ipAddress: req.ip
          }
        });

        return { passed: true, xpReward: challenge.xpReward, totalXp: updatedUser.totalXp, participation };
      });

      if (!result.passed) {
        return res.status(400).json({ success: false, passed: false, error: result.message });
      }

      res.status(200).json({
        success: true,
        passed: true,
        message: `Challenge verified & completed (+${result.xpReward} XP)!`,
        ...result
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = LearningController;
