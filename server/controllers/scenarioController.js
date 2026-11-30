// server/controllers/scenarioController.js
// Scenarios controller: 8-Chapter Campaign, Custom MongoDB Scenario CRUD, & CGWB 2025 Real Data
const { ScenarioDocRepository } = require('../models/mongoose/ScenarioDocument');
const { PREBUILT_SCENARIOS } = require('../data/scenariosCatalog');
const { CGWB_NATIONAL_SUMMARY, CGWB_REGIONAL_PROFILES } = require('../data/cgwbData2025');
const { AppError } = require('../middleware/errorHandler');

class ScenarioController {
  static getPrebuilt(req, res) {
    res.status(200).json({
      success: true,
      count: PREBUILT_SCENARIOS.length,
      scenarios: PREBUILT_SCENARIOS
    });
  }

  static getPrebuiltById(req, res, next) {
    const { id } = req.params;
    const scenario = PREBUILT_SCENARIOS.find((s) => s.id === id);
    if (!scenario) {
      return next(new AppError('Scenario not found.', 404));
    }
    res.status(200).json({
      success: true,
      scenario
    });
  }

  static getCgwbReferenceData(req, res) {
    res.status(200).json({
      success: true,
      nationalSummary: CGWB_NATIONAL_SUMMARY,
      regionalProfiles: CGWB_REGIONAL_PROFILES
    });
  }

  // Unit IV: Mongoose Document CRUD for Custom Scenarios
  static async createCustom(req, res, next) {
    try {
      const {
        title,
        regionType,
        aquiferType,
        initialWaterTableMbgl,
        initialTds,
        initialBudget,
        specificYield,
        targetTurns,
        narrative,
        events,
        tags
      } = req.body;

      const slug =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') +
        '-' +
        Math.random().toString(36).slice(2, 6);

      const scenario = await ScenarioDocRepository.create({
        title,
        slug,
        creatorId: req.user.id,
        regionType: regionType || 'HARD_ROCK_DECCAN',
        aquiferType: aquiferType || 'UNCONFINED',
        initialWaterTableMbgl: Number(initialWaterTableMbgl) || 22.0,
        initialTds: Number(initialTds) || 480,
        initialBudget: Number(initialBudget) || 60000,
        specificYield: Number(specificYield) || 0.12,
        targetTurns: Number(targetTurns) || 12,
        narrative: narrative || {
          background: 'Community created custom scenario.',
          challenge: 'Manage groundwater sustainably.',
          victoryCondition: 'Maintain safe aquifer status.'
        },
        events: events || [],
        tags: tags || ['Custom', 'Community']
      });

      res.status(201).json({
        success: true,
        message: 'Custom groundwater scenario published successfully.',
        scenario
      });
    } catch (err) {
      next(err);
    }
  }

  static async getCustom(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const result = await ScenarioDocRepository.find({}, { page, limit });
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  static async updateCustom(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await ScenarioDocRepository.findById(id);
      if (!existing) throw new AppError('Custom scenario not found.', 404);
      if (existing.creatorId !== req.user.id && req.user.role !== 'ADMIN') {
        throw new AppError('Forbidden: You can only edit your own custom scenarios.', 403);
      }

      const allowedUpdate = {};
      const stringFields = ['title', 'regionType', 'aquiferType', 'status'];
      const numericFields = ['initialWaterTableMbgl', 'initialTds', 'initialBudget', 'specificYield', 'targetTurns'];
      const objectFields = ['narrative', 'events', 'tags'];

      stringFields.forEach((f) => {
        if (req.body[f] !== undefined) allowedUpdate[f] = String(req.body[f]).trim();
      });
      numericFields.forEach((f) => {
        if (req.body[f] !== undefined && Number.isFinite(Number(req.body[f]))) {
          allowedUpdate[f] = Number(req.body[f]);
        }
      });
      objectFields.forEach((f) => {
        if (req.body[f] !== undefined) allowedUpdate[f] = req.body[f];
      });

      const updated = await ScenarioDocRepository.updateById(id, allowedUpdate);
      res.status(200).json({
        success: true,
        message: 'Custom scenario updated.',
        scenario: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteCustom(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await ScenarioDocRepository.findById(id);
      if (!existing) throw new AppError('Custom scenario not found.', 404);
      if (existing.creatorId !== req.user.id && req.user.role !== 'ADMIN') {
        throw new AppError('Forbidden: You can only delete your own custom scenarios.', 403);
      }

      await ScenarioDocRepository.deleteById(id);
      res.status(200).json({
        success: true,
        message: 'Custom scenario removed.'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = {
  ScenarioController,
  PREBUILT_SCENARIOS
};
