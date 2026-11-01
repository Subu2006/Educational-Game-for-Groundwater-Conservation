// server/controllers/scenarioController.js
// Scenarios controller: Built-in Story Missions + Mongoose Custom Scenario Documents
const { ScenarioDocRepository } = require('../models/mongoose/ScenarioDocument');
const { AppError } = require('../middleware/errorHandler');

const PREBUILT_SCENARIOS = [
  {
    id: 'sunderpur-village',
    title: 'The Vanishing Wells of Sunderpur',
    category: 'RURAL_AGRICULTURE',
    difficulty: 'EASY',
    region: 'Hard-Rock Deccan Basalt Plateau',
    initialWaterTable: 28.5,
    initialBudget: 55000,
    targetTurns: 12,
    badgeAward: 'VILLAGE_WATER_RESCUER',
    thumbnail: 'wheat-field',
    narrative: {
      intro: 'Sunderpur village once had abundant open dug wells. However, over the past decade, 80 deep borewells were drilled to cultivate water-thirsty sugarcane. Piezometers now show the water table has plunged to 28.5 meters below ground level. Shallow wells have run dry, and women must walk 3 kilometers daily for potable water.',
      challenge: 'Balance agricultural food security and farmer livelihood while bringing the Stage of Extraction down from 124% (Over-Exploited) to below 85% (Safe).',
      victoryCondition: 'Achieve water table depth < 20 mbgl and Sustainability Score >= 75 by Turn 12.'
    },
    suggestedPolicies: ['AGRI_DRIP_IRRIGATION', 'AGRI_CROP_DIVERSIFICATION', 'IND_CHECK_DAMS_WATERSHED']
  },
  {
    id: 'neer-city',
    title: 'The Concrete Sponge of Neer City',
    category: 'URBAN_INFRASTRUCTURE',
    difficulty: 'MEDIUM',
    region: 'Rapidly Urbanizing Alluvial Valley',
    initialWaterTable: 34.0,
    initialBudget: 75000,
    targetTurns: 12,
    badgeAward: 'URBAN_SPONGE_CITY',
    thumbnail: 'city-skyline',
    narrative: {
      intro: 'Neer City has paved 78% of its watershed with asphalt roads and multi-story towers. During monsoon, streets suffer disastrous flash floods while the underlying unconfined aquifer starves. Concurrently, old municipal distribution pipes leak 38% of treated water into the subsoil as non-revenue water.',
      challenge: 'Transform Neer City into an eco-sponge city! Prevent stormwater runoff, repair municipal leakage, and introduce greywater reuse in high-rises.',
      victoryCondition: 'Harness Rooftop RWH and Leak Detection to achieve Sustainability Score >= 80 and Citizen Happiness >= 82%.'
    },
    suggestedPolicies: ['DOM_ROOFTOP_RWH', 'DOM_LEAK_DETECTION', 'DOM_GREYWATER_RECYCLING']
  },
  {
    id: 'udyog-nagar',
    title: 'The Toxic Plume of Udyog Industrial Zone',
    category: 'INDUSTRIAL_POLLUTION',
    difficulty: 'HARD',
    region: 'Coastal Petrochemical & Dye Corridor',
    initialWaterTable: 22.0,
    initialBudget: 90000,
    targetTurns: 12,
    badgeAward: 'POLLUTION_TERMINATOR',
    thumbnail: 'factory-chimney',
    narrative: {
      intro: 'Udyog Nagar hosts 45 textile dyeing and electroplating units. Unscrupulous factories have been pumping toxic, heavy-metal laden effluent directly into dry injection wells to evade surface monitoring. TDS levels have spiked to 1,280 mg/L, causing skin diseases and poisoning drinking water for 50,000 residents.',
      challenge: 'Enforce strict industrial environmental governance! Mandate Zero Liquid Discharge (ZLD) plants and install deep multi-barrier recharge shafts to flush the plume.',
      victoryCondition: 'Reduce TDS < 500 mg/L while preserving industrial economic viability.'
    },
    suggestedPolicies: ['IND_ZERO_LIQUID_DISCHARGE', 'IND_INJECTION_WELLS', 'DOM_TIERED_TARIFFS']
  },
  {
    id: 'thar-arid-resilience',
    title: 'The 1000-Day Drought of Maru Pradesh',
    category: 'CLIMATE_CRISIS',
    difficulty: 'EXPERT',
    region: 'Hyper-Arid Sandy Basin (300mm Annual Rain)',
    initialWaterTable: 38.0,
    initialBudget: 48000,
    targetTurns: 12,
    badgeAward: 'DROUGHT_IMMORTAL',
    thumbnail: 'desert-dune',
    narrative: {
      intro: 'A brutal multi-year El Niño has struck the desert region of Maru Pradesh. Rainfall has plummeted by 65%. Water tankers are gouging prices, and cattle are perishing. The aquifer is at 38 mbgl—within 7 meters of catastrophic well-field collapse.',
      challenge: 'Survive consecutive drought seasons through traditional stepwells (baolis), climate-hardy pearl millet, and community water rationing.',
      victoryCondition: 'Prevent water table from exceeding 44 mbgl and avoid bankruptcy throughout the 12-season drought.'
    },
    suggestedPolicies: ['AGRI_CROP_DIVERSIFICATION', 'AGRI_SOIL_MULCHING', 'DOM_TIERED_TARIFFS', 'IND_CHECK_DAMS_WATERSHED']
  }
];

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

  // Unit IV: Mongoose Document CRUD for Custom Scenarios
  static async createCustom(req, res, next) {
    try {
      const {
        title,
        regionType,
        aquiferType,
        initialWaterTableMbgl,
        specificYield,
        targetTurns,
        narrative,
        events,
        tags
      } = req.body;

      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') + '-' + Math.random().toString(36).substr(2, 4);

      const scenario = await ScenarioDocRepository.create({
        title,
        slug,
        creatorId: req.user.id,
        regionType: regionType || 'HARD_ROCK_DECCAN',
        aquiferType: aquiferType || 'UNCONFINED',
        initialWaterTableMbgl: Number(initialWaterTableMbgl) || 22.0,
        specificYield: Number(specificYield) || 0.12,
        targetTurns: targetTurns || 12,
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
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const result = await ScenarioDocRepository.find({}, { page, limit });

      res.status(200).json({
        success: true,
        ...result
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
