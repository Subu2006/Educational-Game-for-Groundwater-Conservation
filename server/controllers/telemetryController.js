// server/controllers/telemetryController.js
// Unit IV: MongoDB & Mongoose Telemetry CRUD, Pagination, and Water Audits
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');
const { WaterAuditRepository } = require('../models/mongoose/WaterAudit');
const { AppError } = require('../middleware/errorHandler');

class TelemetryController {
  /**
   * Fetches paginated telemetry time-series for a game session
   * Showcases Mongoose skip, limit, lean, and virtual fields
   */
  static async getSessionTelemetry(req, res, next) {
    try {
      const { sessionId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const result = await TelemetryRepository.findBySession(sessionId, { page, limit });

      res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Creates a school or household water audit record
   */
  static async createWaterAudit(req, res, next) {
    try {
      const {
        institutionName,
        population,
        roofCatchmentAreaSqM,
        annualRainfallMm,
        runoffCoefficient,
        perCapitaDailyConsumptionLiters,
        fixtures
      } = req.body;

      const audit = await WaterAuditRepository.create({
        userId: req.user.id,
        institutionName,
        population: Number(population),
        roofCatchmentAreaSqM: Number(roofCatchmentAreaSqM),
        annualRainfallMm: Number(annualRainfallMm),
        runoffCoefficient: Number(runoffCoefficient) || 0.85,
        perCapitaDailyConsumptionLiters: Number(perCapitaDailyConsumptionLiters) || 135,
        fixtures: fixtures || []
      });

      res.status(201).json({
        success: true,
        message: 'Water audit calculation completed successfully.',
        audit
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Lists water audits created by current user
   */
  static async getMyWaterAudits(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const result = await WaterAuditRepository.findByUser(req.user.id, { page, limit });

      res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = TelemetryController;
