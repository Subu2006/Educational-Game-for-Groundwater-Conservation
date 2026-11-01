// server/models/mongoose/ScenarioDocument.js
// Unit IV: Mongoose Document for Custom Groundwater Scenarios
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore } = require('../../config/mongo');

const ScenarioDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Scenario title is required'],
      trim: true,
      maxlength: 120
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    creatorId: {
      type: String,
      required: true,
      index: true
    },
    regionType: {
      type: String,
      enum: ['ALLUVIAL_PLAIN', 'HARD_ROCK_DECCAN', 'COASTAL_AQUIFER', 'ARID_DESERT'],
      default: 'HARD_ROCK_DECCAN'
    },
    aquiferType: {
      type: String,
      enum: ['UNCONFINED', 'CONFINED', 'SEMI_CONFINED'],
      default: 'UNCONFINED'
    },
    initialWaterTableMbgl: {
      type: Number,
      required: true,
      min: 1.0,
      max: 120.0
    },
    specificYield: {
      type: Number,
      default: 0.12, // Porosity available for yield (0.05 to 0.30)
      min: 0.01,
      max: 0.4
    },
    targetTurns: {
      type: Number,
      default: 12
    },
    narrative: {
      background: { type: String, required: true },
      challenge: { type: String, required: true },
      victoryCondition: { type: String, required: true }
    },
    events: [
      {
        turn: { type: Number, required: true },
        name: { type: String, required: true },
        rainfallModifier: { type: Number, default: 1.0 }, // 0.5 = 50% drought, 1.4 = heavy monsoon
        description: { type: String, required: true }
      }
    ],
    tags: [{ type: String, trim: true }]
  },
  {
    timestamps: true
  }
);

let MongooseScenarioModel;
try {
  MongooseScenarioModel = mongoose.model('ScenarioDocument', ScenarioDocumentSchema);
} catch (e) {
  MongooseScenarioModel = mongoose.model('ScenarioDocument');
}

class ScenarioDocRepository {
  static async create(data) {
    if (isMongoConnected()) {
      return await MongooseScenarioModel.create(data);
    }
    const doc = {
      _id: 'scen_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryStore.scenarios.push(doc);
    return doc;
  }

  static async find(query = {}, { page = 1, limit = 10 } = {}) {
    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        MongooseScenarioModel.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        MongooseScenarioModel.countDocuments(query)
      ]);
      return { items, total, page, pages: Math.ceil(total / limit) };
    }

    let filtered = [...inMemoryStore.scenarios];
    if (query.creatorId) filtered = filtered.filter((s) => s.creatorId === query.creatorId);
    if (query.regionType) filtered = filtered.filter((s) => s.regionType === query.regionType);
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    return { items, total, page, pages: Math.ceil(total / limit) || 1 };
  }

  static async findById(id) {
    if (isMongoConnected()) {
      return await MongooseScenarioModel.findById(id).lean();
    }
    return inMemoryStore.scenarios.find((s) => s._id === id || s.slug === id) || null;
  }
}

module.exports = {
  ScenarioDocument: MongooseScenarioModel,
  ScenarioDocRepository
};
