// server/models/mongoose/WaterAudit.js
// Unit IV: Mongoose Schema for School & Community Water Auditing
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore } = require('../../config/mongo');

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
      min: [10, 'Roof area must be at least 10 sq.m']
    },
    annualRainfallMm: {
      type: Number,
      required: true,
      min: [50, 'Annual rainfall must be at least 50 mm']
    },
    runoffCoefficient: {
      type: Number,
      default: 0.85, // 0.85 for concrete roof, 0.70 for tiles
      min: 0.5,
      max: 0.95
    },
    perCapitaDailyConsumptionLiters: {
      type: Number,
      required: true,
      default: 135 // Standard Bureau of Indian Standards (BIS) LPCD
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

// Virtual: Potential Rainwater Harvesting Volume (Liters/year)
// Formula: Area (sq.m) * Rainfall (mm) * Runoff Coefficient
WaterAuditSchema.virtual('annualRwhPotentialLiters').get(function () {
  return Math.round(
    this.roofCatchmentAreaSqM * this.annualRainfallMm * (this.runoffCoefficient || 0.85)
  );
});

// Virtual: Total Annual Water Demand (Liters/year)
WaterAuditSchema.virtual('annualWaterDemandLiters').get(function () {
  return Math.round(this.population * this.perCapitaDailyConsumptionLiters * 365);
});

// Virtual: Self-Sufficiency Index (%)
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
      _id: 'audit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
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
    return doc;
  }

  static async findByUser(userId, { page = 1, limit = 10 } = {}) {
    if (isMongoConnected()) {
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        MongooseWaterAuditModel.find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        MongooseWaterAuditModel.countDocuments({ userId })
      ]);
      return { items, total, page, pages: Math.ceil(total / limit) };
    }

    const filtered = inMemoryStore.audits.filter((a) => a.userId === userId);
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
