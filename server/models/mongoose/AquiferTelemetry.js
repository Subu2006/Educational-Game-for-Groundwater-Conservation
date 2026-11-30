// server/models/mongoose/AquiferTelemetry.js
// Unit IV: Mongoose Schema, Model, Validation, Virtuals, and Persistent Fallback
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore, persistFallbackToDisk } = require('../../config/mongo');

const AquiferTelemetrySchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: [true, 'Session ID is required for telemetry recording'],
      index: true
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
      index: true
    },
    turn: {
      type: Number,
      required: true,
      min: [1, 'Turn count cannot be less than 1']
    },
    piezometerReadingMbgl: {
      type: Number,
      required: true,
      min: [0, 'Water table cannot be above ground level (negative depth)']
    },
    darcyHydraulicGradient: {
      type: Number,
      default: 0.002
    },
    soilMoisturePercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 35.0
    },
    electricalConductivityUsCm: {
      type: Number,
      default: 650.0
    },
    fluorideConcentrationMgL: {
      type: Number,
      default: 0.8
    },
    nitrateConcentrationMgL: {
      type: Number,
      default: 18.5
    },
    saltwaterWedgeKm: {
      type: Number,
      default: 0
    },
    extractionBreakdown: {
      agriculture: { type: Number, default: 0 },
      domestic: { type: Number, default: 0 },
      industrial: { type: Number, default: 0 }
    },
    rechargeBreakdown: {
      naturalInfiltration: { type: Number, default: 0 },
      rainwaterHarvesting: { type: Number, default: 0 },
      checkDams: { type: Number, default: 0 }
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters']
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

AquiferTelemetrySchema.virtual('stressCategory').get(function () {
  const totalExt = (this.extractionBreakdown?.agriculture || 0) +
    (this.extractionBreakdown?.domestic || 0) +
    (this.extractionBreakdown?.industrial || 0);
  const totalRch = (this.rechargeBreakdown?.naturalInfiltration || 0) +
    (this.rechargeBreakdown?.rainwaterHarvesting || 0) +
    (this.rechargeBreakdown?.checkDams || 0);
  if (totalRch <= 0) return 'OVER_EXPLOITED';
  const ratio = (totalExt / totalRch) * 100;
  if (ratio < 70) return 'SAFE';
  if (ratio <= 90) return 'SEMI_CRITICAL';
  if (ratio <= 100) return 'CRITICAL';
  return 'OVER_EXPLOITED';
});

let MongooseTelemetryModel;
try {
  MongooseTelemetryModel = mongoose.model('AquiferTelemetry', AquiferTelemetrySchema);
} catch (e) {
  MongooseTelemetryModel = mongoose.model('AquiferTelemetry');
}

function computeStressCategory(doc) {
  const totalExt = (doc.extractionBreakdown?.agriculture || 0) +
    (doc.extractionBreakdown?.domestic || 0) +
    (doc.extractionBreakdown?.industrial || 0);
  const totalRch = (doc.rechargeBreakdown?.naturalInfiltration || 0) +
    (doc.rechargeBreakdown?.rainwaterHarvesting || 0) +
    (doc.rechargeBreakdown?.checkDams || 0);
  if (totalRch <= 0) return 'OVER_EXPLOITED';
  const ratio = (totalExt / totalRch) * 100;
  if (ratio < 70) return 'SAFE';
  if (ratio <= 90) return 'SEMI_CRITICAL';
  if (ratio <= 100) return 'CRITICAL';
  return 'OVER_EXPLOITED';
}

class TelemetryRepository {
  static async create(data) {
    if (isMongoConnected()) {
      return await MongooseTelemetryModel.create(data);
    }
    const doc = {
      _id: 'tel_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      ...data,
      stressCategory: computeStressCategory(data),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    inMemoryStore.telemetries.push(doc);
    persistFallbackToDisk();
    return doc;
  }

  static async findBySession(sessionId, { page = 1, limit = 20 } = {}) {
    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [docs, total] = await Promise.all([
        MongooseTelemetryModel.find({ sessionId })
          .sort({ turn: 1 })
          .skip(skip)
          .limit(limit),
        MongooseTelemetryModel.countDocuments({ sessionId })
      ]);
      const items = docs.map((d) => d.toObject({ virtuals: true }));
      return { items, total, page, pages: Math.ceil(total / limit) || 1 };
    }

    const filtered = inMemoryStore.telemetries
      .filter((t) => t.sessionId === sessionId)
      .sort((a, b) => a.turn - b.turn);
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    return { items, total, page, pages: Math.ceil(total / limit) || 1 };
  }

  static async getLatest(sessionId) {
    if (isMongoConnected()) {
      const doc = await MongooseTelemetryModel.findOne({ sessionId })
        .sort({ turn: -1 });
      return doc ? doc.toObject({ virtuals: true }) : null;
    }
    const sessionLogs = inMemoryStore.telemetries
      .filter((t) => t.sessionId === sessionId)
      .sort((a, b) => b.turn - a.turn);
    return sessionLogs[0] || null;
  }
}

module.exports = {
  AquiferTelemetry: MongooseTelemetryModel,
  TelemetryRepository
};
