// server/models/mongoose/ScenarioDocument.js
// Unit IV: Mongoose Document CRUD for Custom & Teacher-Generated Groundwater Scenarios
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore, persistFallbackToDisk } = require('../../config/mongo');

const ScenarioDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Scenario title is required'],
      trim: true,
      maxlength: 140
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
    initialTds: {
      type: Number,
      default: 450,
      min: 100,
      max: 5000
    },
    initialBudget: {
      type: Number,
      default: 60000
    },
    specificYield: {
      type: Number,
      default: 0.12,
      min: 0.01,
      max: 0.4
    },
    targetTurns: {
      type: Number,
      default: 12
    },
    status: {
      type: String,
      enum: ['PUBLISHED', 'DRAFT', 'ARCHIVED'],
      default: 'PUBLISHED'
    },
    version: {
      type: Number,
      default: 1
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
        rainfallModifier: { type: Number, default: 1.0 },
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
      _id: 'scen_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      status: 'PUBLISHED',
      version: 1,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryStore.scenarios.push(doc);
    persistFallbackToDisk();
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
      return { items, total, page, pages: Math.ceil(total / limit) || 1 };
    }

    let filtered = [...inMemoryStore.scenarios];
    if (query.creatorId) filtered = filtered.filter((s) => s.creatorId === query.creatorId);
    if (query.regionType) filtered = filtered.filter((s) => s.regionType === query.regionType);
    if (query.status) filtered = filtered.filter((s) => s.status === query.status);
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    return { items, total, page, pages: Math.ceil(total / limit) || 1 };
  }

  static async findById(id) {
    if (isMongoConnected()) {
      const bySlug = await MongooseScenarioModel.findOne({ slug: id }).lean();
      if (bySlug) return bySlug;
      if (mongoose.Types.ObjectId.isValid(id)) {
        return await MongooseScenarioModel.findById(id).lean();
      }
      return null;
    }
    return inMemoryStore.scenarios.find((s) => s._id === id || s.slug === id) || null;
  }

  static buildLookupFilter(id) {
    const raw = String(id || '').trim();
    const slug = raw.toLowerCase();
    return mongoose.Types.ObjectId.isValid(raw)
      ? { $or: [{ slug }, { _id: raw }] }
      : { slug };
  }

  static async updateById(id, updates) {
    if (isMongoConnected()) {
      const safeUpdates = { ...updates };
      delete safeUpdates._id;
      delete safeUpdates.__v;
      return await MongooseScenarioModel.findOneAndUpdate(
        this.buildLookupFilter(id),
        { ...safeUpdates, $inc: { version: 1 } },
        { new: true, runValidators: true }
      ).lean();
    }
    const idx = inMemoryStore.scenarios.findIndex((s) => s._id === id || s.slug === id);
    if (idx === -1) return null;
    inMemoryStore.scenarios[idx] = {
      ...inMemoryStore.scenarios[idx],
      ...updates,
      version: (inMemoryStore.scenarios[idx].version || 1) + 1,
      updatedAt: new Date()
    };
    persistFallbackToDisk();
    return inMemoryStore.scenarios[idx];
  }

  static async deleteById(id) {
    if (isMongoConnected()) {
      return await MongooseScenarioModel.findOneAndDelete(this.buildLookupFilter(id)).lean();
    }
    const idx = inMemoryStore.scenarios.findIndex((s) => s._id === id || s.slug === id);
    if (idx === -1) return null;
    const [removed] = inMemoryStore.scenarios.splice(idx, 1);
    persistFallbackToDisk();
    return removed;
  }
}

module.exports = {
  ScenarioDocument: MongooseScenarioModel,
  ScenarioDocRepository
};
