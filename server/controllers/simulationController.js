// server/controllers/simulationController.js
// Unit II & V: Simulation Controller coordinating Prisma Sessions, Engine, Future Vision, & Telemetry
const prisma = require('../config/prisma');
const { SimulationEngine } = require('../services/simulationEngine');
const { calculateVolumetricWaterBalance } = require('../services/watershedBalanceService');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');
const { ScenarioDocRepository } = require('../models/mongoose/ScenarioDocument');
const { PREBUILT_SCENARIOS } = require('../data/scenariosCatalog');
const gameEvents = require('../services/gameEventManager');
const ExportService = require('../services/exportService');
const { AppError } = require('../middleware/errorHandler');

class SimulationController {
  static getPolicies(req, res) {
    const policies = SimulationEngine.getPolicies();
    res.status(200).json({
      success: true,
      count: policies.length,
      policies
    });
  }

  static async startSession(req, res, next) {
    try {
      const { mode = 'SANDBOX', scenarioId = null, customParams = {} } = req.body;
      const userId = req.user.id;

      let resolvedParams = { ...customParams };

      // Check if scenarioId refers to a custom MongoDB ScenarioDocument
      if (scenarioId && !PREBUILT_SCENARIOS.some((s) => s.id === scenarioId)) {
        const customDoc = await ScenarioDocRepository.findById(scenarioId);
        if (customDoc) {
          resolvedParams = {
            scenarioTitle: customDoc.title,
            regionName: customDoc.regionType,
            aquiferType: customDoc.aquiferType,
            initialWaterTable: customDoc.initialWaterTableMbgl,
            initialTds: customDoc.initialTds || 480,
            initialBudget: customDoc.initialBudget || 60000,
            specificYield: customDoc.specificYield || 0.12,
            isCoastal: customDoc.regionType === 'COASTAL_AQUIFER',
            droughtMode: customDoc.regionType === 'ARID_DESERT',
            maxTurns: customDoc.targetTurns || 12,
            ...customParams
          };
        }
      }

      const initialState = SimulationEngine.initializeState({
        mode,
        scenarioId,
        customParams: resolvedParams
      });

      const session = await prisma.$transaction(async (tx) => {
        const created = await tx.gameSession.create({
          data: {
            userId,
            mode,
            scenarioId,
            season: initialState.season,
            currentTurn: initialState.turn,
            maxTurns: initialState.maxTurns,
            initialWaterTable: initialState.initialWaterTable,
            currentWaterTable: initialState.currentWaterTable,
            annualExtraction: initialState.annualExtraction,
            annualRecharge: initialState.annualRecharge,
            stageOfExtraction: initialState.stageOfExtraction,
            waterQualityTds: initialState.waterQualityTds,
            citizenHappiness: initialState.citizenHappiness,
            foodSecurityIndex: initialState.foodSecurityIndex,
            budget: initialState.budget,
            sustainabilityScore: initialState.sustainabilityScore,
            status: initialState.status,
            decisionsHistory: JSON.stringify([]),
            aquiferStateJson: JSON.stringify(initialState),
            version: 1
          }
        });

        await tx.simulationTurn.create({
          data: {
            sessionId: created.id,
            turnNumber: 1,
            season: initialState.season,
            policiesEnacted: JSON.stringify([]),
            waterTableMbgl: initialState.currentWaterTable,
            stageOfExtraction: initialState.stageOfExtraction,
            waterQualityTds: initialState.waterQualityTds,
            sustainabilityScore: initialState.sustainabilityScore,
            budgetRemaining: initialState.budget,
            narrative: `Initial survey for ${initialState.aquiferParams?.regionName || scenarioId || 'Sandbox'}`
          }
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'SIMULATION_STARTED',
            details: JSON.stringify({ sessionId: created.id, mode, scenarioId }),
            ipAddress: req.ip
          }
        });

        return created;
      });

      await TelemetryRepository.create({
        sessionId: session.id,
        userId,
        turn: 1,
        piezometerReadingMbgl: initialState.currentWaterTable,
        darcyHydraulicGradient: 0.002,
        soilMoisturePercentage: 38.0,
        electricalConductivityUsCm: initialState.waterQualityTds * 1.5,
        fluorideConcentrationMgL: 0.6,
        nitrateConcentrationMgL: 15.0,
        saltwaterWedgeKm: initialState.saltwaterWedgeKm || 0,
        extractionBreakdown: initialState.extractionBreakdown,
        rechargeBreakdown: initialState.rechargeBreakdown,
        notes: 'Initial watershed baseline survey recorded.'
      });

      res.status(201).json({
        success: true,
        message: 'New groundwater management session created.',
        sessionId: session.id,
        state: {
          ...initialState,
          version: session.version,
          id: session.id
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Resumes the user's latest active IN_PROGRESS session (optionally matching scenarioId)
   */
  static async getActiveSession(req, res, next) {
    try {
      const userId = req.user.id;
      const { scenarioId } = req.query;

      const session = await prisma.gameSession.findFirst({
        where: {
          userId,
          status: 'IN_PROGRESS',
          ...(scenarioId ? { scenarioId } : {})
        },
        orderBy: { updatedAt: 'desc' }
      });

      if (!session) {
        return res.status(200).json({ success: true, session: null, state: null });
      }

      let state = null;
      try {
        state = session.aquiferStateJson && session.aquiferStateJson !== '{}' ? JSON.parse(session.aquiferStateJson) : null;
      } catch (e) {
        state = null;
      }

      if (!state) {
        state = SimulationEngine.initializeState({ mode: session.mode, scenarioId: session.scenarioId });
        state.turn = session.currentTurn;
        state.currentWaterTable = session.currentWaterTable;
        state.budget = session.budget;
        state.sustainabilityScore = session.sustainabilityScore;
      }

      res.status(200).json({
        success: true,
        sessionId: session.id,
        state: { ...state, version: session.version, id: session.id }
      });
    } catch (err) {
      next(err);
    }
  }

  static async executeTurn(req, res, next) {
    try {
      const { sessionId, selectedPolicies = [], climateEventMultiplier, expectedVersion } = req.body;
      const userId = req.user.id;

      const session = await prisma.gameSession.findUnique({ where: { id: sessionId } });
      if (!session) throw new AppError('Game session not found.', 404);
      if (session.userId !== userId) throw new AppError('Unauthorized: You do not own this game session.', 403);
      if (session.status !== 'IN_PROGRESS') {
        throw new AppError(`Cannot execute turn. Game concluded with status '${session.status}'.`, 400);
      }
      if (expectedVersion !== undefined && Number(expectedVersion) !== session.version) {
        throw new AppError('Concurrent turn conflict: session state changed. Reload active session.', 409);
      }

      let currentState = null;
      try {
        currentState =
          session.aquiferStateJson && session.aquiferStateJson !== '{}'
            ? JSON.parse(session.aquiferStateJson)
            : null;
      } catch (e) {
        currentState = null;
      }

      const pastDecisions = JSON.parse(session.decisionsHistory || '[]');
      if (!currentState) {
        const activePolicies = [];
        pastDecisions.forEach((d) => {
          if (Array.isArray(d.selectedPolicies)) activePolicies.push(...d.selectedPolicies);
        });
        currentState = {
          ...SimulationEngine.initializeState({ mode: session.mode, scenarioId: session.scenarioId }),
          turn: session.currentTurn,
          maxTurns: session.maxTurns,
          season: session.season,
          currentWaterTable: session.currentWaterTable,
          annualExtraction: session.annualExtraction,
          annualRecharge: session.annualRecharge,
          stageOfExtraction: session.stageOfExtraction,
          waterQualityTds: session.waterQualityTds,
          citizenHappiness: session.citizenHappiness,
          foodSecurityIndex: session.foodSecurityIndex,
          budget: session.budget,
          sustainabilityScore: session.sustainabilityScore,
          enactedPolicies: activePolicies,
          status: session.status
        };
      }

      const nextState = SimulationEngine.executeTurn(currentState, selectedPolicies, {
        rainfallOverrideMultiplier: climateEventMultiplier
      });

      const newHistory = [
        ...pastDecisions,
        {
          turn: currentState.turn,
          season: currentState.season,
          selectedPolicies,
          resultWaterTable: nextState.currentWaterTable,
          resultTds: nextState.waterQualityTds,
          resultSustainability: nextState.sustainabilityScore,
          timestamp: new Date()
        }
      ];

      const latestTurnLog = nextState.turnLogs[nextState.turnLogs.length - 1] || {};
      const updatedSession = await prisma.$transaction(async (tx) => {
        // Optimistic Concurrency Control (prevents lost-update race across simultaneous turn posts)
        const cas = await tx.gameSession.updateMany({
          where: {
            id: sessionId,
            userId,
            version: session.version,
            status: 'IN_PROGRESS'
          },
          data: {
            currentTurn: nextState.turn,
            season: nextState.season,
            currentWaterTable: nextState.currentWaterTable,
            annualExtraction: nextState.annualExtraction,
            annualRecharge: nextState.annualRecharge,
            stageOfExtraction: nextState.stageOfExtraction,
            waterQualityTds: nextState.waterQualityTds,
            citizenHappiness: nextState.citizenHappiness,
            foodSecurityIndex: nextState.foodSecurityIndex,
            budget: nextState.budget,
            sustainabilityScore: nextState.sustainabilityScore,
            status: nextState.status,
            decisionsHistory: JSON.stringify(newHistory),
            aquiferStateJson: JSON.stringify(nextState),
            version: { increment: 1 }
          }
        });

        if (cas.count === 0) {
          throw new AppError('Concurrent turn execution conflict detected. Please retry with latest state.', 409);
        }

        await tx.simulationTurn.upsert({
          where: {
            sessionId_turnNumber: { sessionId, turnNumber: nextState.turn }
          },
          update: {
            season: nextState.season,
            policiesEnacted: JSON.stringify(selectedPolicies),
            waterTableMbgl: nextState.currentWaterTable,
            stageOfExtraction: nextState.stageOfExtraction,
            waterQualityTds: nextState.waterQualityTds,
            sustainabilityScore: nextState.sustainabilityScore,
            budgetRemaining: nextState.budget,
            narrative: latestTurnLog.message || `Turn ${nextState.turn} completed.`
          },
          create: {
            sessionId,
            turnNumber: nextState.turn,
            season: nextState.season,
            policiesEnacted: JSON.stringify(selectedPolicies),
            waterTableMbgl: nextState.currentWaterTable,
            stageOfExtraction: nextState.stageOfExtraction,
            waterQualityTds: nextState.waterQualityTds,
            sustainabilityScore: nextState.sustainabilityScore,
            budgetRemaining: nextState.budget,
            narrative: latestTurnLog.message || `Turn ${nextState.turn} completed.`
          }
        });

        return tx.gameSession.findUnique({ where: { id: sessionId } });
      });

      await TelemetryRepository.create({
        sessionId,
        userId,
        turn: nextState.turn,
        piezometerReadingMbgl: nextState.currentWaterTable,
        darcyHydraulicGradient: Number((0.002 * (nextState.currentWaterTable / 20)).toFixed(4)),
        soilMoisturePercentage: Math.max(15, Math.min(68, 42 - (nextState.currentWaterTable - 20) * 0.5)),
        electricalConductivityUsCm: nextState.waterQualityTds * 1.5,
        fluorideConcentrationMgL: Number((0.5 + Math.max(0, (nextState.currentWaterTable - 25) * 0.06)).toFixed(2)),
        nitrateConcentrationMgL: 18.0,
        saltwaterWedgeKm: nextState.saltwaterWedgeKm || 0,
        extractionBreakdown: nextState.extractionBreakdown,
        rechargeBreakdown: nextState.rechargeBreakdown,
        notes: `Turn ${currentState.turn} completed in ${currentState.season}.`
      });

      // Emit Unit I EventEmitter domain events
      if (nextState.waterTableAlarm) {
        gameEvents.emit('ALARM_LOW_WATER_TABLE', {
          sessionId,
          userId,
          depth: nextState.currentWaterTable,
          turn: currentState.turn
        });
      }
      if (nextState.stageOfExtraction > 100) {
        gameEvents.emit('ALARM_OVER_EXPLOITATION', {
          sessionId,
          userId,
          stageOfExtraction: nextState.stageOfExtraction
        });
      }

      // Achievement & Knowledge Card triggers
      if (
        selectedPolicies.includes('DOM_ROOFTOP_RWH') ||
        selectedPolicies.includes('IND_CHECK_DAMS_WATERSHED') ||
        selectedPolicies.includes('IND_INJECTION_WELLS')
      ) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'FIRST_RECHARGE' });
      }
      if (
        selectedPolicies.includes('AGRI_DRIP_IRRIGATION') &&
        (selectedPolicies.includes('AGRI_CROP_DIVERSIFICATION') || nextState.enactedPolicies.includes('AGRI_CROP_DIVERSIFICATION'))
      ) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'AGRI_REVOLUTION' });
      }
      if (selectedPolicies.includes('DOM_LEAK_DETECTION')) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'LEAK_DETECTIVE' });
      }
      if (selectedPolicies.includes('IND_ZERO_LIQUID_DISCHARGE') && nextState.waterQualityTds <= 550) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'POLLUTION_TERMINATOR' });
      }

      if (nextState.status === 'WON') {
        const scenarioMeta = PREBUILT_SCENARIOS.find((s) => s.id === session.scenarioId);
        if (scenarioMeta?.badgeAward) {
          gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: scenarioMeta.badgeAward });
        }
        if (scenarioMeta?.unlockCard) {
          gameEvents.emit('KNOWLEDGE_CARD_UNLOCKED', { userId, cardCode: scenarioMeta.unlockCard, sourceType: 'MISSION' });
        }
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', { userId, achievementCode: 'WATERSHED_GUARDIAN' });
      }

      const evaluation = SimulationEngine.evaluateMissionOutcome(nextState);
      let replayCompression = null;
      try {
        const rawBytes = Buffer.byteLength(JSON.stringify(nextState), 'utf-8');
        const gzBuf = await ExportService.compressSnapshot(nextState);
        replayCompression = {
          originalBytes: rawBytes,
          compressedBytes: gzBuf.length,
          compressionRatioPct: Number(((1 - gzBuf.length / Math.max(1, rawBytes)) * 100).toFixed(1))
        };
      } catch (e) {
        replayCompression = null;
      }

      res.status(200).json({
        success: true,
        message: `Turn ${currentState.turn} processed successfully.`,
        evaluation,
        replayCompression,
        state: {
          ...nextState,
          version: updatedSession.version,
          stars: evaluation.stars,
          id: updatedSession.id
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static calculateRwhTank(req, res) {
    const result = SimulationEngine.calculateRainwaterHarvesting(req.body || req.query || {});
    res.status(200).json({ success: true, ...result });
  }

  /**
   * Scientific Volumetric Watershed Balance + WQI + 5-Pillar Sustainability Simulator
   */
  static runWaterBalanceModel(req, res, next) {
    try {
      const result = calculateVolumetricWaterBalance(req.body || {});
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  /**
   * "See the Future" (Future Vision Mode): +1, +5, +10, +20 year deterministic projection
   */
  static projectFutureVision(req, res, next) {
    try {
      const { state } = req.body;
      const baseState = state || SimulationEngine.initializeState();
      const projection = SimulationEngine.projectFuture(baseState, [1, 5, 10, 20]);
      res.status(200).json({
        success: true,
        ...projection
      });
    } catch (err) {
      next(err);
    }
  }

  static async getSession(req, res, next) {
    try {
      const { id } = req.params;
      const session = await prisma.gameSession.findUnique({
        where: { id },
        include: {
          user: { select: { username: true, fullName: true } },
          turns: { orderBy: { turnNumber: 'asc' } }
        }
      });
      if (!session) throw new AppError('Game session not found.', 404);
      if (session.userId !== req.user.id && req.user.role === 'STUDENT') {
        throw new AppError('Forbidden: You do not own this game session.', 403);
      }
      res.status(200).json({ success: true, session });
    } catch (err) {
      next(err);
    }
  }

  static async getUserSessions(req, res, next) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const skip = (page - 1) * limit;

      const [sessions, total] = await Promise.all([
        prisma.gameSession.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.gameSession.count({ where: { userId } })
      ]);

      res.status(200).json({
        success: true,
        page,
        pages: Math.ceil(total / limit) || 1,
        total,
        sessions
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = SimulationController;
