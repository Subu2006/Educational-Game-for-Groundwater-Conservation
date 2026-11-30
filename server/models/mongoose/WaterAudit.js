// server/models/mongoose/WaterAudit.js
// Unit IV: Mongoose Schema for School & Community Water Auditing
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore, persistFallbackToDisk } = require('../../config/mongo');

const WaterAuditSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    institutionName: {
      type: String,
      required: [true, 'Institution or community name is required'],
      trim: true
    },
    population: {
      type: Number,
      required: true,
      min: [1, 'Population must be at least 1']
    },
    roofCatchmentAreaSqM: {
      type: Number,
      required: true,
      min: [5, 'Roof area must be at least 5 sq.m']
    },
    annualRainfallMm: {
      type: Number,
      required: true,
      min: [50, 'Annual rainfall must be at least 50 mm']
    },
    runoffCoefficient: {
      type: Number,
      default: 0.85,
      min: 0.5,
      max: 0.95
    },
    perCapitaDailyConsumptionLiters: {
      type: Number,
      required: true,
      default: 135
    },
    fixtures: [
      {
        type: { type: String, required: true },
        count: { type: Number, default: 0 },
        leakingCount: { type: Number, default: 0 }
      }
    ],
    recommendations: [{ type: String }]
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

WaterAuditSchema.virtual('annualRwhPotentialLiters').get(function () {
  return Math.round(
    this.roofCatchmentAreaSqM * this.annualRainfallMm * (this.runoffCoefficient || 0.85)
  );
});

WaterAuditSchema.virtual('annualWaterDemandLiters').get(function () {
  return Math.round(this.population * this.perCapitaDailyConsumptionLiters * 365);
});

WaterAuditSchema.virtual('rwhSelfSufficiencyPercentage').get(function () {
  const demand = this.population * this.perCapitaDailyConsumptionLiters * 365;
  if (!demand) return 0;
  const potential = this.roofCatchmentAreaSqM * this.annualRainfallMm * (this.runoffCoefficient || 0.85);
  return Math.min(100, Math.round((potential / demand) * 100));
});

let MongooseWaterAuditModel;
try {
  MongooseWaterAuditModel = mongoose.model('WaterAudit', WaterAuditSchema);
} catch (e) {
  MongooseWaterAuditModel = mongoose.model('WaterAudit');
}

class WaterAuditRepository {
  static async create(data) {
    if (isMongoConnected()) {
      return await MongooseWaterAuditModel.create(data);
    }
    const doc = {
      _id: 'audit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      ...data,
      annualRwhPotentialLiters: Math.round(data.roofCatchmentAreaSqM * data.annualRainfallMm * (data.runoffCoefficient || 0.85)),
      annualWaterDemandLiters: Math.round(data.population * data.perCapitaDailyConsumptionLiters * 365),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    doc.rwhSelfSufficiencyPercentage = Math.min(
      100,
      Math.round((doc.annualRwhPotentialLiters / (doc.annualWaterDemandLiters || 1)) * 100)
    );
    inMemoryStore.audits.push(doc);
    persistFallbackToDisk();
    return doc;
  }

  static async findByUser(userId, { page = 1, limit = 10 } = {}) {
    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [docs, total] = await Promise.all([
        MongooseWaterAuditModel.find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        MongooseWaterAuditModel.countDocuments({ userId })
      ]);
      const items = docs.map((d) => d.toObject({ virtuals: true }));
      return { items, total, page, pages: Math.ceil(total / limit) || 1 };
    }

    const filtered = inMemoryStore.audits
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    return { items, total, page, pages: Math.ceil(total / limit) || 1 };
  }
}

module.exports = {
  WaterAudit: MongooseWaterAuditModel,
  WaterAuditRepository
};
