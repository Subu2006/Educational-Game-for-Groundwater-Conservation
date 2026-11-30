// server/models/mongoose/KnowledgeCard.js
// Unit IV: Mongoose Document Model for Unlockable Educational Knowledge Cards & Hydro-Journal
const mongoose = require('mongoose');
const { isMongoConnected, inMemoryStore, persistFallbackToDisk } = require('../../config/mongo');

const KnowledgeCardSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['AQUIFERS', 'RECHARGE', 'IRRIGATION', 'POLLUTION', 'COASTAL', 'CLIMATE', 'GOVERNANCE'],
      default: 'AQUIFERS'
    },
    summary: { type: String, required: true },
    keyFormulaOrMetric: { type: String },
    realWorldExample: { type: String },
    sourceCitation: { type: String, default: 'CGWB / UNESCO IHP' },
    rarity: { type: String, enum: ['CORE', 'FIELD', 'DISCOVERY'], default: 'CORE' }
  },
  { timestamps: true }
);

let MongooseKnowledgeModel;
try {
  MongooseKnowledgeModel = mongoose.model('KnowledgeCard', KnowledgeCardSchema);
} catch (e) {
  MongooseKnowledgeModel = mongoose.model('KnowledgeCard');
}

const DEFAULT_KNOWLEDGE_CARDS = [
  {
    code: 'CARD_AQUIFER_BASICS',
    title: 'The Living Aquifer & Specific Yield',
    category: 'AQUIFERS',
    summary: 'Groundwater fills microscopic pore spaces and rock fractures below the vadose zone. Specific Yield (Sy) quantifies how much water drains by gravity.',
    keyFormulaOrMetric: 'ΔHead = (Recharge − Extraction) / (Basin Area × Sy)',
    realWorldExample: 'Alluvial sand (Sy ~20%) holds 5x more drainable water per meter than hard basalt (Sy ~4%).',
    sourceCitation: 'CGWB Basic Hydrogeology Guide',
    rarity: 'CORE'
  },
  {
    code: 'CARD_DRIP_MILLETS',
    title: 'More Crop Per Drop: Drip + Nutri-Millets',
    category: 'IRRIGATION',
    summary: 'Flood irrigation wastes >50% of water to evaporation. Shifting sugarcane/paddy acreage to precision drip and millets cuts groundwater draft dramatically.',
    keyFormulaOrMetric: 'Paddy: ~4,000 L/kg vs Pearl Millet (Bajra): <800 L/kg',
    realWorldExample: 'Community micro-irrigation programs in Gujarat & Maharashtra stabilized falling tubewell yields.',
    sourceCitation: 'ICAR / PMKSY Technical Manual',
    rarity: 'CORE'
  },
  {
    code: 'CARD_URBAN_SPONGE',
    title: 'Urban Sponge Cities & First-Flush RWH',
    category: 'RECHARGE',
    summary: 'Asphalt and roofs shed 80% of rainfall into drains. Permeable pavers, rain gardens, and filtered rooftop recharge shafts restore urban water tables.',
    keyFormulaOrMetric: 'RWH Liters = Roof Area (m²) × Rainfall (mm) × Runoff Coeff (0.85)',
    realWorldExample: 'Mandatory RWH in Chennai helped lift shallow dug well levels across residential wards.',
    sourceCitation: 'NIUA & CPWD RWH Manual',
    rarity: 'CORE'
  },
  {
    code: 'CARD_PLUME_REMEDIATION',
    title: 'Aquifer Contamination & Zero Liquid Discharge',
    category: 'POLLUTION',
    summary: 'Untreated industrial brines and high-nitrate runoff migrate along Darcy hydraulic gradients. Never inject unscreened stormwater into contaminated zones.',
    keyFormulaOrMetric: 'BIS Safe TDS ≤ 500 mg/L | Nitrate ≤ 45 mg/L | Fluoride ≤ 1.5 mg/L',
    realWorldExample: 'Closed-loop ZLD textile parks in Tiruppur recover >95% of industrial process water.',
    sourceCitation: 'CPCB & CGWB Recharge Safety Guidelines',
    rarity: 'FIELD'
  },
  {
    code: 'CARD_MAR_STRUCTURES',
    title: 'Check Dam Cascades & Recharge Shafts',
    category: 'RECHARGE',
    summary: 'Check dams impound stream runoff across gentle slopes; deep recharge shafts pierce impermeable clay aquitards to replenish confined strata.',
    keyFormulaOrMetric: 'Check dams recharge wells 2–3 km downstream during monsoon',
    realWorldExample: 'Ralegan Siddhi and Hiware Bazar watersheds reversed chronic drought through ridge-to-valley check dams.',
    sourceCitation: 'CGWB Master Plan for Artificial Recharge',
    rarity: 'CORE'
  },
  {
    code: 'CARD_BAOLI_DROUGHT',
    title: 'Ancient Wisdom: Stepwells (Baolis) & Johads',
    category: 'CLIMATE',
    summary: 'Traditional earthen johads and stone baolis harvest erratic desert rain and foster community water budgeting without diesel or electric pumps.',
    keyFormulaOrMetric: 'Over 10,000 revived johads across Alwar rejuvenated seasonal rivers',
    realWorldExample: 'Tarun Bharat Sangh community johad revival restored dried rivers like the Arvari in Rajasthan.',
    sourceCitation: 'CSE Dying Wisdom Heritage Archive',
    rarity: 'DISCOVERY'
  },
  {
    code: 'CARD_GHYBEN_HERZBERG',
    title: 'Coastal Saline Wedge & Ghyben-Herzberg Law',
    category: 'COASTAL',
    summary: 'Fresh groundwater floats over denser ocean water. Lowering the freshwater table by 1m causes saltwater intrusion to rise ~40m upward/inland.',
    keyFormulaOrMetric: 'z = 40 × h (Freshwater depth below sea level)',
    realWorldExample: 'Coastal salinity ingress prevention bands in Saurashtra pair tidal regulators with recharge shafts.',
    sourceCitation: 'CGWB Coastal Aquifer Atlas',
    rarity: 'FIELD'
  },
  {
    code: 'CARD_CGWB_GOVERNANCE',
    title: 'India Groundwater Balance & Equity Charter',
    category: 'GOVERNANCE',
    summary: 'India extracts 247.22 BCM out of 407.75 BCM extractable groundwater (60.63% SOE), yet 730 blocks are Over-Exploited—requiring local water budgeting.',
    keyFormulaOrMetric: 'SOE (%) = (Annual Extraction / Extractable Resource) × 100',
    realWorldExample: 'Atal Bhujal Yojana empowers Gram Panchayats to read piezometers and plan local crop water budgets.',
    sourceCitation: 'CGWB Dynamic Assessment 2025',
    rarity: 'DISCOVERY'
  }
];

class KnowledgeCardRepository {
  static async listAll() {
    if (isMongoConnected()) {
      const count = await MongooseKnowledgeModel.countDocuments();
      if (count === 0) {
        await MongooseKnowledgeModel.insertMany(DEFAULT_KNOWLEDGE_CARDS);
      }
      return await MongooseKnowledgeModel.find().lean();
    }
    if (inMemoryStore.knowledgeCards.length === 0) {
      inMemoryStore.knowledgeCards.push(...DEFAULT_KNOWLEDGE_CARDS);
      persistFallbackToDisk();
    }
    return inMemoryStore.knowledgeCards;
  }
}

module.exports = {
  KnowledgeCard: MongooseKnowledgeModel,
  KnowledgeCardRepository,
  DEFAULT_KNOWLEDGE_CARDS
};
