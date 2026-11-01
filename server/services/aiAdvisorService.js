// server/services/aiAdvisorService.js
// Unit VI: LLM Integration with Grounded Hydrological Heuristic Fallback
const https = require('https');

const HYDROLOGY_KNOWLEDGE_BASE = [
  {
    keywords: ['recharge', 'artificial recharge', 'shaft', 'percolation', 'check dam'],
    title: 'Artificial Groundwater Recharge Mechanisms',
    response: `Artificial recharge involves augmenting natural groundwater replenishment by directing surface water into underground aquifers. 

Key Techniques:
1. **Check Dams & Nala Bunds**: Constructed across seasonal streams to impound runoff, reducing velocity and encouraging infiltration through stream beds.
2. **Percolation Tanks**: Large surface reservoirs in semi-arid hard-rock terrains designed exclusively to submerge weathered bedrock and recharge downstream agricultural wells.
3. **Recharge Shafts & Injection Wells**: Necessary in areas with impermeable surface clay layers (aquitards) to conduit rainwater directly into deeper semi-confined aquifers.
4. **Rooftop Rainwater Harvesting (RWH)**: Captures clean urban runoff from building terraces via sand-gravel filters into recharge pits.`
  },
  {
    keywords: ['darcy', 'hydraulic conductivity', 'permeability', 'specific yield', 'storage'],
    title: "Darcy's Law and Aquifer Hydraulics",
    response: `Groundwater movement is governed by Darcy's Law: 
**Q = -K * A * (dh/dl)**
Where:
- **Q**: Volumetric flow rate (m³/day)
- **K**: Hydraulic Conductivity (m/day), representing the rock/soil ability to transmit water
- **A**: Cross-sectional flow area (m²)
- **dh/dl**: Hydraulic gradient (change in hydraulic head per unit distance)

**Specific Yield (Sy)** is the ratio of water that an unconfined aquifer releases by gravity drainage. For example, unconfined alluvial sand has Sy ≈ 0.20 (20% drainable storage), whereas unweathered granite or basalt has Sy < 0.03.`
  },
  {
    keywords: ['fluoride', 'arsenic', 'tds', 'salinity', 'contamination', 'water quality'],
    title: 'Hydrochemical Impacts of Groundwater Over-Pumping',
    response: `Severe over-extraction does not merely empty the aquifer; it triggers severe hydrochemical deterioration:

1. **Fluoride Leaching**: In hard-rock granite/gneiss terrains (e.g., Rajasthan, Telangana), depleting the water table forces extraction from deep fracture zones where prolonged rock-water interaction dissolves minerals like fluorite and apatite, causing dental and skeletal fluorosis.
2. **Arsenic Contamination**: In alluvial deltaic basins (e.g., Gangetic plain), water table fluctuations alter redox conditions, releasing geogenic arsenic into shallow drinking water.
3. **Coastal Saline Intrusion (Ghyben-Herzberg Principle)**: For every 1 meter the freshwater water table is depressed below sea level, the dense saltwater wedge rises by ~40 meters, turning agricultural wells permanently brackish!`
  },
  {
    keywords: ['drip', 'flood', 'irrigation', 'agriculture', 'crop', 'millet', 'paddy', 'sugarcane'],
    title: 'Sustainable Agricultural Water Management',
    response: `Agriculture accounts for roughly 75% to 85% of all global groundwater withdrawals.

Strategic Interventions:
1. **Micro-Irrigation**: Drip systems deliver water directly to the plant root zone with 90-95% efficiency, compared to conventional furrow/flood irrigation which loses over 50% to evaporation and deep percolation.
2. **Crop Diversification**: Shifting from water-guzzling crops (Paddy requires ~4,000 L/kg; Sugarcane requires ~2,500 L/kg) to climate-resilient nutri-cereals (Ragi, Bajra, Sorghum, pulses requiring <800 L/kg).
3. **Soil Mulching**: Covering soil with organic dry biomass reduces evaporation losses by 20-30% and keeps soil biology active.`
  },
  {
    keywords: ['stage of extraction', 'cgwb', 'over exploited', 'critical', 'safe'],
    title: 'Central Ground Water Board (CGWB) Aquifer Classification',
    response: `The **Stage of Groundwater Extraction (SOE)** evaluates the sustainability of an administrative block:
**SOE (%) = (Total Annual Groundwater Extraction / Annual Extractable Groundwater Resource) * 100**

Classification:
- **Safe (< 70%)**: Extraction is well within replenishment capacity.
- **Semi-Critical (70% - 90%)**: Significant stress; strict regulation needed.
- **Critical (90% - 100%)**: Unsustainable threshold; zero new industrial permits.
- **Over-Exploited (> 100%)**: Aquifer mining! Groundwater is being permanently depleted faster than rain can ever recharge it.`
  }
];

class AIAdvisorService {
  /**
   * Generates educational advice based on user question and current game state
   */
  static async askQuestion({ question, context = {} }) {
    const qLower = question.toLowerCase().trim();

    // 1. If context includes game state, provide custom diagnostic critique
    let scenarioReview = '';
    if (context.currentWaterTable && context.stageOfExtraction) {
      scenarioReview = this.generateDiagnosticReview(context);
    }

    // 2. Check for Gemini API key if user has configured external LLM
    if (process.env.GEMINI_API_KEY) {
      try {
        const externalResponse = await this.callGeminiAPI(question, context);
        if (externalResponse) {
          return {
            source: 'GEMINI_AI',
            answer: externalResponse,
            scenarioReview
          };
        }
      } catch (err) {
        console.warn('[AIAdvisor] Gemini API call failed, using heuristic engine:', err.message);
      }
    }

    // 3. Built-in Hydrological Expert Engine Fallback (Deterministic, educational, instant)
    let bestMatch = null;
    let highestScore = 0;

    for (const item of HYDROLOGY_KNOWLEDGE_BASE) {
      let score = 0;
      for (const kw of item.keywords) {
        if (qLower.includes(kw)) score += 2;
      }
      if (score > highestScore) {
        highestScore = score;
        bestMatch = item;
      }
    }

    if (bestMatch && highestScore > 0) {
      return {
        source: 'AQUAMENTOR_EXPERT_SYSTEM',
        topic: bestMatch.title,
        answer: bestMatch.response,
        scenarioReview: scenarioReview || 'Remember: Sustainable groundwater management balances annual extraction with natural and artificial recharge.'
      };
    }

    // Default general advisor response
    return {
      source: 'AQUAMENTOR_EXPERT_SYSTEM',
      topic: 'Groundwater Conservation Guidance',
      answer: `Hello! I am **AquaMentor**, your groundwater hydrology guide. 

Here are key principles to keep in mind:
- **Aquifer Storage**: Groundwater is not an infinite underground lake; it flows through porous rock and sand.
- **Recharge vs Extraction**: If extraction exceeds annual recharge, the water table declines, increasing pumping costs and concentrating minerals like TDS and Fluoride.
- **Actionable Steps**: Invest in check dams and rooftop rainwater harvesting for recharge, and transition to precision drip irrigation to cut agricultural waste.

You can ask me questions about *Darcy's Law*, *Drip Irrigation*, *Check Dams*, *Water Quality / TDS*, *Fluoride Leaching*, or *Central Ground Water Board (CGWB) classifications*!`,
      scenarioReview
    };
  }

  /**
   * Generates a targeted assessment of the player's active simulation state
   */
  static generateDiagnosticReview(state) {
    const { currentWaterTable, stageOfExtraction, budget, waterQualityTds, turn } = state;
    const tips = [];

    if (stageOfExtraction > 100) {
      tips.push('⚠️ **CRITICAL OVERDRAFT**: Your Stage of Extraction is ' + stageOfExtraction + '%. You are actively mining fossil groundwater! Immediately enact Agricultural Crop Diversification and Check Dams.');
    } else if (stageOfExtraction > 85) {
      tips.push('⚡ **SEMI-CRITICAL STRESS**: Extraction is nearing natural recharge limits (' + stageOfExtraction + '%). Mandate Rooftop RWH in the domestic sector.');
    } else {
      tips.push('✅ **SAFE HYDROLOGICAL BALANCE**: Stage of extraction is ' + stageOfExtraction + '%. Keep maintaining recharge structures!');
    }

    if (currentWaterTable > 35.0) {
      tips.push('📉 **WATER TABLE DEPRESSION**: Water table has sunk to ' + currentWaterTable + ' mbgl. Shallow dug wells are drying up.');
    }

    if (waterQualityTds > 600) {
      tips.push('🧪 **WATER QUALITY ALERT**: TDS has risen to ' + waterQualityTds + ' mg/L due to mineral leaching from over-pumping deep fracture zones.');
    }

    if (budget < 15000) {
      tips.push('💰 **TIGHT BUDGET**: Treasury funds are low ($' + budget + '). Focus on cost-effective policies like Soil Mulching and Tiered Water Tariffs.');
    }

    return tips.join('\n\n');
  }

  /**
   * Optional Gemini API integration (AWD Unit VI)
   */
  static async callGeminiAPI(userQuery, context) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;

    const systemPrompt = `You are AquaMentor, an expert environmental engineering and hydrogeology mentor in an educational web game about groundwater conservation.
Explain concepts clearly to undergraduate and high school students with scientific accuracy, practical examples, and actionable conservation tips.
Current Game Context: Turn ${context.turn || 1}, Water Table: ${context.currentWaterTable || 20} mbgl, SOE: ${context.stageOfExtraction || 80}%, Budget: $${context.budget || 50000}.`;

    const requestBody = JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\nStudent Question: ${userQuery}` }]
        }
      ],
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 600
      }
    });

    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(requestBody)
        },
        timeout: 8000
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
            resolve(text || null);
          } catch (e) {
            resolve(null);
          }
        });
      });

      req.on('error', (e) => reject(e));
      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });

      req.write(requestBody);
      req.end();
    });
  }
}

module.exports = AIAdvisorService;
