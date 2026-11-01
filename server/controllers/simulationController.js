// server/controllers/simulationController.js
// Unit II & V: Simulation Controller coordinating Prisma Sessions, Engine, and Telemetry
const prisma = require('../config/prisma');
const { SimulationEngine, POLICY_CATALOG } = require('../services/simulationEngine');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');
const gameEvents = require('../services/gameEventManager');
const { AppError } = require('../middleware/errorHandler');

class SimulationController {
  /**
   * Returns catalog of all available sector policies
   */
  static getPolicies(req, res) {
    const policies = SimulationEngine.getPolicies();
    res.status(200).json({
      success: true,
      count: policies.length,
      policies
    });
  }

  /**
   * Starts a new game simulation session
   */
  static async startSession(req, res, next) {
    try {
      const { mode = 'SANDBOX', scenarioId = null, customParams = {} } = req.body;
      const userId = req.user.id;

      // Initialize engine simulation state
      const initialState = SimulationEngine.initializeState({
        mode,
        scenarioId,
        customParams
      });

      // Persist in Prisma
      const session = await prisma.gameSession.create({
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
          decisionsHistory: JSON.stringify([])
        }
      });

      // Record Turn 1 initial telemetry in Mongoose / Document store
      await TelemetryRepository.create({
        sessionId: session.id,
        userId,
        turn: 1,
        piezometerReadingMbgl: initialState.currentWaterTable,
        darcyHydraulicGradient: 0.002,
        soilMoisturePercentage: 38.0,
        electricalConductivityUsCm: 550.0,
        fluorideConcentrationMgL: 0.6,
        nitrateConcentrationMgL: 15.0,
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
          id: session.id
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Executes a turn decision (allocating policies and advancing 1 hydrological season)
   */
  static async executeTurn(req, res, next) {
    try {
      const { sessionId, selectedPolicies = [] } = req.body;
      const userId = req.user.id;

      // Fetch session from Prisma
      const session = await prisma.gameSession.findUnique({
        where: { id: sessionId }
      });

      if (!session) {
        throw new AppError('Game session not found.', 404);
      }

      if (session.userId !== userId) {
        throw new AppError('Unauthorized: You do not own this game session.', 403);
      }

      if (session.status !== 'IN_PROGRESS') {
        throw new AppError(`Cannot execute turn. Game has concluded with status '${session.status}'.`, 400);
      }

      // Reconstruct state for engine execution
      const pastDecisions = JSON.parse(session.decisionsHistory || '[]');
      const activePolicies = [];
      pastDecisions.forEach((d) => {
        if (Array.isArray(d.selectedPolicies)) {
          activePolicies.push(...d.selectedPolicies);
        }
      });

      const currentState = {
        mode: session.mode,
        scenarioId: session.scenarioId,
        turn: session.currentTurn,
        maxTurns: session.maxTurns,
        seasonIndex: (session.currentTurn - 1) % 4,
        season: session.season,
        initialWaterTable: session.initialWaterTable,
        currentWaterTable: session.currentWaterTable,
        annualExtraction: session.annualExtraction,
        annualRecharge: session.annualRecharge,
        stageOfExtraction: session.stageOfExtraction,
        waterQualityTds: session.waterQualityTds,
        citizenHappiness: session.citizenHappiness,
        foodSecurityIndex: session.foodSecurityIndex,
        budget: session.budget,
        sustainabilityScore: session.sustainabilityScore,
        extractionBreakdown: {
          agriculture: session.annualExtraction * 0.72,
          domestic: session.annualExtraction * 0.18,
          industrial: session.annualExtraction * 0.10
        },
        rechargeBreakdown: {
          naturalInfiltration: session.annualRecharge * 0.75,
          rainwaterHarvesting: session.annualRecharge * 0.10,
          checkDams: session.annualRecharge * 0.15
        },
        enactedPolicies: activePolicies,
        turnLogs: [],
        status: session.status
      };

      // Run simulation engine physics & hydrologic balance
      const nextState = SimulationEngine.executeTurn(currentState, selectedPolicies);

      // Record this turn in decision history
      const newHistory = [
        ...pastDecisions,
        {
          turn: currentState.turn,
          season: currentState.season,
          selectedPolicies,
          resultWaterTable: nextState.currentWaterTable,
          resultSustainability: nextState.sustainabilityScore,
          timestamp: new Date()
        }
      ];

      // Update Prisma Session record
      const updatedSession = await prisma.gameSession.update({
        where: { id: sessionId },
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
          decisionsHistory: JSON.stringify(newHistory)
        }
      });

      // Unit IV: Record turn telemetry in Mongoose / Document Store
      await TelemetryRepository.create({
        sessionId,
        userId,
        turn: nextState.turn,
        piezometerReadingMbgl: nextState.currentWaterTable,
        darcyHydraulicGradient: 0.002,
        soilMoisturePercentage: Math.max(15, Math.min(65, 40 - (nextState.currentWaterTable - 20) * 0.5)),
        electricalConductivityUsCm: nextState.waterQualityTds * 1.5,
        fluorideConcentrationMgL: Number((0.5 + Math.max(0, (nextState.currentWaterTable - 25) * 0.06)).toFixed(2)),
        nitrateConcentrationMgL: 18.0,
        extractionBreakdown: nextState.extractionBreakdown,
        rechargeBreakdown: nextState.rechargeBreakdown,
        notes: `Turn ${currentState.turn} completed in ${currentState.season}.`
      });

      // Unit I: Trigger Domain Events via EventEmitter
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

      // Check achievements
      if (selectedPolicies.includes('DOM_ROOFTOP_RWH') || selectedPolicies.includes('IND_CHECK_DAMS_WATERSHED')) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', {
          userId,
          achievementCode: 'FIRST_RECHARGE'
        });
      }

      if (selectedPolicies.includes('AGRI_DRIP_IRRIGATION') && selectedPolicies.includes('AGRI_CROP_DIVERSIFICATION')) {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', {
          userId,
          achievementCode: 'AGRI_REVOLUTION'
        });
      }

      if (nextState.status === 'WON') {
        gameEvents.emit('ACHIEVEMENT_UNLOCKED', {
          userId,
          achievementCode: 'WATERSHED_GUARDIAN'
        });
      }

      res.status(200).json({
        success: true,
        message: `Turn ${currentState.turn} processed successfully.`,
        state: {
          ...nextState,
          id: updatedSession.id
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Fetches an existing game session
   */
  static async getSession(req, res, next) {
    try {
      const { id } = req.params;
      const session = await prisma.gameSession.findUnique({
        where: { id },
        include: { user: { select: { username: true, fullName: true } } }
      });

      if (!session) {
        throw new AppError('Game session not found.', 404);
      }

      res.status(200).json({
        success: true,
        session
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Lists all past sessions of logged-in user with pagination
   */
  static async getUserSessions(req, res, next) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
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
