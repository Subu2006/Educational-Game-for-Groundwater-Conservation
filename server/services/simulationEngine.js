// server/services/simulationEngine.js
// Scientifically grounded Hydrological Groundwater Simulation Engine
// Based on Central Ground Water Board (CGWB) & UNESCO Water Resource Guidelines

/**
 * Aquifer hydrogeological parameters (Hard-rock Deccan / Semi-arid Alluvium)
 */
const DEFAULT_AQUIFER = {
  basinAreaSqKm: 100,            // 100 sq km watershed
  specificYield: 0.12,           // Sy = 12% (unconfined aquifer storage coefficient)
  criticalDepthMbgl: 45.0,       // Wells run dry below 45 mbgl
  optimalDepthMbgl: 12.0,        // Healthy pre-monsoon equilibrium
  baselineRainfallMm: 850,       // Annual average precipitation
  soilInfiltrationFactor: 0.18,  // 18% of rainfall naturally recharges unconfined aquifer
  baseTdsMgL: 380,               // Baseline fresh TDS (mg/L)
  deepMineralLeachFactor: 14.5   // TDS increase per meter drawn past 30 mbgl
};

/**
 * Sector action catalog with costs, water impacts, and educational rationales
 */
const POLICY_CATALOG = {
  // --- Agriculture Sector ---
  AGRI_DRIP_IRRIGATION: {
    id: 'AGRI_DRIP_IRRIGATION',
    category: 'AGRICULTURE',
    title: 'Precision Drip & Sprinkler Micro-Irrigation',
    cost: 12000,
    waterSavedMcm: 18.5,
    cropYieldModifier: 1.15,
    description: 'Replaces conventional flood furrow irrigation with targeted root-zone emitters.',
    rationale: 'Flood irrigation wastes up to 55% of pumped water through evaporation and percolation below the root zone. Drip delivers 90%+ water application efficiency.'
  },
  AGRI_CROP_DIVERSIFICATION: {
    id: 'AGRI_CROP_DIVERSIFICATION',
    category: 'AGRICULTURE',
    title: 'Crop Diversification: Millets & Pulses Shift',
    cost: 6500,
    waterSavedMcm: 22.0,
    cropYieldModifier: 0.95,
    description: 'Transition 35% of paddy/sugarcane acreage to climate-smart millets (Ragi, Jowar) and legumes.',
    rationale: 'Paddy requires ~3,000 to 5,000 liters of water per kg of grain. Nutri-cereals need less than 800 liters and restore soil nitrogen naturally.'
  },
  AGRI_SOIL_MULCHING: {
    id: 'AGRI_SOIL_MULCHING',
    category: 'AGRICULTURE',
    title: 'Organic Mulching & Laser Land Levelling',
    cost: 4000,
    waterSavedMcm: 8.0,
    cropYieldModifier: 1.05,
    description: 'Cover farm beds with crop residue and precision-level fields with laser scraper.',
    rationale: 'Suppresses soil evaporation, retains root-zone capillary water, and reduces irrigation frequency by 20%.'
  },
  AGRI_SOLAR_PUMP_REGULATION: {
    id: 'AGRI_SOLAR_PUMP_REGULATION',
    category: 'AGRICULTURE',
    title: 'Smart Metering & Grid Feed-in for Solar Pumps',
    cost: 7500,
    waterSavedMcm: 12.0,
    cropYieldModifier: 1.0,
    description: 'Equip solar agricultural pumps with smart meters and buy back surplus electricity.',
    rationale: 'Free solar power incentivizes round-the-clock over-pumping. Allowing farmers to sell solar electricity to the grid creates an economic incentive to turn off pumps!'
  },

  // --- Domestic / Municipal Sector ---
  DOM_LEAK_DETECTION: {
    id: 'DOM_LEAK_DETECTION',
    category: 'DOMESTIC',
    title: 'Acoustic Pipe Leak Detection & Rapid Repair',
    cost: 8500,
    waterSavedMcm: 9.5,
    happinessModifier: 1.08,
    description: 'Deploy ultrasonic sensors to detect and seal underground distribution mains ruptures.',
    rationale: 'Municipal pipelines typically lose 30-40% of treated potable water as Non-Revenue Water (NRW) before reaching household taps.'
  },
  DOM_ROOFTOP_RWH: {
    id: 'DOM_ROOFTOP_RWH',
    category: 'DOMESTIC',
    title: 'Mandatory Rooftop Rainwater Harvesting (RWH)',
    cost: 11000,
    rechargeAddedMcm: 15.0,
    happinessModifier: 1.05,
    description: 'Retrofit buildings with gutter filters, first-flush diverters, and recharge pit shafts.',
    rationale: 'Urban concretization turns 80% of rainfall into stormwater runoff. RWH bypasses impermeable roofs directly into the water table.'
  },
  DOM_GREYWATER_RECYCLING: {
    id: 'DOM_GREYWATER_RECYCLING',
    category: 'DOMESTIC',
    title: 'Decentralized Community Greywater Recycling',
    cost: 9500,
    waterSavedMcm: 11.0,
    happinessModifier: 1.04,
    description: 'Dual-plumbing reed bed filtration to reuse sink/shower drainage for flushing and parks.',
    rationale: 'Greywater represents 60-70% of residential wastewater and requires only minimal biological treatment for non-potable reuse.'
  },
  DOM_TIERED_TARIFFS: {
    id: 'DOM_TIERED_TARIFFS',
    category: 'DOMESTIC',
    title: 'Volumetric Tiered Water Pricing & Conservation Education',
    cost: 3000,
    waterSavedMcm: 7.5,
    happinessModifier: 0.96, // Slight initial pushback from high consumers
    description: 'Subsidize lifeline domestic water (first 100 LPCD), but apply steep tariffs on excessive consumption.',
    rationale: 'Economic pricing discourages car-washing and lawn-sprinkling with purified groundwater.'
  },

  // --- Industry & Recharge Infrastructure ---
  IND_ZERO_LIQUID_DISCHARGE: {
    id: 'IND_ZERO_LIQUID_DISCHARGE',
    category: 'INDUSTRIAL',
    title: 'Zero Liquid Discharge (ZLD) Effluent Treatment',
    cost: 15000,
    waterSavedMcm: 14.0,
    pollutionReducedTds: 120,
    description: 'Mandate closed-loop membrane filtration and evaporators in industrial estates.',
    rationale: 'Industrial effluents contaminated with heavy metals or salts ruin entire aquifers for decades. ZLD recovers 95% of industrial water for re-use.'
  },
  IND_CHECK_DAMS_WATERSHED: {
    id: 'IND_CHECK_DAMS_WATERSHED',
    category: 'RECHARGE',
    title: 'Cascade of Check Dams & Percolation Tanks',
    cost: 13500,
    rechargeAddedMcm: 24.0,
    happinessModifier: 1.10,
    description: 'Construct stone masonry check dams and contour bunds across seasonal stream ravines.',
    rationale: 'Slows down torrential monsoon flash floods, promotes natural deep percolation, and rejuvenates dried-up open dug wells downstream.'
  },
  IND_INJECTION_WELLS: {
    id: 'IND_INJECTION_WELLS',
    category: 'RECHARGE',
    title: 'Direct Aquifer Artificial Recharge Shafts',
    cost: 10500,
    rechargeAddedMcm: 16.5,
    pollutionReducedTds: 40,
    description: 'Drill recharge shafts with multi-layer silt/sand filters into deep semi-confined strata.',
    rationale: 'Injects surplus clean floodwater past impermeable clay aquitards directly into depleted deep aquifers.'
  }
};

/**
 * Seasonal definitions and climate multipliers
 */
const SEASONS = [
  { name: 'MONSOON', rainfallMultiplier: 2.2, agriDemandMultiplier: 0.6, label: 'Monsoon Rains (High Infiltration)' },
  { name: 'POST_MONSOON', rainfallMultiplier: 0.8, agriDemandMultiplier: 1.1, label: 'Post-Monsoon / Winter Rabi Season' },
  { name: 'SUMMER', rainfallMultiplier: 0.1, agriDemandMultiplier: 1.5, label: 'Summer Peak Evaporation & Heatwave' },
  { name: 'DROUGHT_SHOCK', rainfallMultiplier: 0.35, agriDemandMultiplier: 1.4, label: 'El Niño Deficit Year (Severe Drought Stress)' }
];

class SimulationEngine {
  /**
   * Initializes a new groundwater basin game state
   */
  static initializeState(options = {}) {
    const {
      mode = 'SANDBOX',
      scenarioId = null,
      customParams = {}
    } = options;

    const initialWaterTable = customParams.initialWaterTable || 22.0; // mbgl
    const baselineExtraction = customParams.annualExtraction || 135.0; // MCM
    const baselineRecharge = customParams.annualRecharge || 140.0;    // MCM

    return {
      mode,
      scenarioId,
      turn: 1,
      maxTurns: customParams.maxTurns || 12, // 12 turns = 3 complete hydrological 4-season cycles
      seasonIndex: 0,
      season: SEASONS[0].name,
      seasonLabel: SEASONS[0].label,
      
      // Groundwater metrics
      initialWaterTable,
      currentWaterTable: initialWaterTable,
      annualExtraction: baselineExtraction,
      annualRecharge: baselineRecharge,
      stageOfExtraction: Number(((baselineExtraction / baselineRecharge) * 100).toFixed(1)),
      waterQualityTds: DEFAULT_AQUIFER.baseTdsMgL,
      waterTableAlarm: false,
      
      // Socio-economic health
      citizenHappiness: 78.0,
      foodSecurityIndex: 82.0,
      budget: customParams.initialBudget || 60000.0,
      sustainabilityScore: 70.0,
      
      // Sector consumption breakdown (MCM)
      extractionBreakdown: {
        agriculture: Number((baselineExtraction * 0.72).toFixed(1)),
        domestic: Number((baselineExtraction * 0.18).toFixed(1)),
        industrial: Number((baselineExtraction * 0.10).toFixed(1))
      },
      rechargeBreakdown: {
        naturalInfiltration: Number((baselineRecharge * 0.75).toFixed(1)),
        rainwaterHarvesting: Number((baselineRecharge * 0.10).toFixed(1)),
        checkDams: Number((baselineRecharge * 0.15).toFixed(1))
      },

      enactedPolicies: [],
      turnLogs: [
        {
          turn: 1,
          message: 'Simulation initialized. Watershed base-level groundwater depth is at ' + initialWaterTable + ' meters below ground level.'
        }
      ],
      status: 'IN_PROGRESS'
    };
  }

  /**
   * Simulates one turn (one agricultural/hydrological season)
   * @param {Object} currentState - Current game state
   * @param {Array<string>} selectedPolicyIds - Array of policy IDs chosen by the player this turn
   */
  static executeTurn(currentState, selectedPolicyIds = []) {
    if (currentState.status !== 'IN_PROGRESS') {
      return currentState;
    }

    const nextTurn = currentState.turn + 1;
    const seasonIndex = (currentState.turn) % SEASONS.length;
    const currentSeason = SEASONS[seasonIndex];

    let budget = currentState.budget;
    let turnCost = 0;
    const newlyEnacted = [];

    // Calculate policy investments and cumulative benefits
    let totalWaterSavedMcm = 0;
    let totalRechargeAddedMcm = 0;
    let happinessModifier = 1.0;
    let cropYieldModifier = 1.0;
    let pollutionReductionTds = 0;

    // Apply selected policies
    for (const policyId of selectedPolicyIds) {
      const policy = POLICY_CATALOG[policyId];
      if (policy) {
        if (budget >= policy.cost) {
          budget -= policy.cost;
          turnCost += policy.cost;
          newlyEnacted.push(policy.title);

          if (policy.waterSavedMcm) totalWaterSavedMcm += policy.waterSavedMcm;
          if (policy.rechargeAddedMcm) totalRechargeAddedMcm += policy.rechargeAddedMcm;
          if (policy.happinessModifier) happinessModifier *= policy.happinessModifier;
          if (policy.cropYieldModifier) cropYieldModifier *= policy.cropYieldModifier;
          if (policy.pollutionReducedTds) pollutionReductionTds += policy.pollutionReducedTds;
        }
      }
    }

    // Passive recurring benefits from previously enacted policies
    const activePolicies = Array.from(new Set([...currentState.enactedPolicies, ...selectedPolicyIds]));
    for (const activeId of activePolicies) {
      const p = POLICY_CATALOG[activeId];
      if (p) {
        if (p.waterSavedMcm) totalWaterSavedMcm += p.waterSavedMcm * 0.5; // continuous saving
        if (p.rechargeAddedMcm) totalRechargeAddedMcm += p.rechargeAddedMcm * 0.7; // structures continue to recharge
      }
    }

    // 1. Calculate Natural Hydrology for this Season
    // Recharge = Infiltration + Artificial Structures
    const seasonalRainfallMm = (DEFAULT_AQUIFER.baselineRainfallMm / 4) * currentSeason.rainfallMultiplier;
    // Infiltration in MCM = Area (100 km2 = 10^8 m2) * Rainfall (m) * Infiltration coeff / 10^6
    const naturalInfiltrationMcm = Number(
      ((DEFAULT_AQUIFER.basinAreaSqKm * (seasonalRainfallMm / 1000) * DEFAULT_AQUIFER.soilInfiltrationFactor)).toFixed(2)
    );
    const totalSeasonalRechargeMcm = Number(
      (naturalInfiltrationMcm + (totalRechargeAddedMcm / 4)).toFixed(2)
    );

    // 2. Calculate Sector Extractions
    // Baseline sector demands adjusted by season and efficiency savings
    let agriExtraction = (currentState.extractionBreakdown.agriculture / 4) * currentSeason.agriDemandMultiplier;
    let domExtraction = (currentState.extractionBreakdown.domestic / 4);
    let indExtraction = (currentState.extractionBreakdown.industrial / 4);

    // Apply water-saving interventions
    const agriSavings = Math.min(agriExtraction * 0.6, (totalWaterSavedMcm / 4) * 0.65);
    const domSavings = Math.min(domExtraction * 0.5, (totalWaterSavedMcm / 4) * 0.20);
    const indSavings = Math.min(indExtraction * 0.5, (totalWaterSavedMcm / 4) * 0.15);

    agriExtraction = Number(Math.max(5.0, agriExtraction - agriSavings).toFixed(2));
    domExtraction = Number(Math.max(3.0, domExtraction - domSavings).toFixed(2));
    indExtraction = Number(Math.max(2.0, indExtraction - indSavings).toFixed(2));

    const totalSeasonalExtractionMcm = Number((agriExtraction + domExtraction + indExtraction).toFixed(2));

    // 3. Water Balance: Delta Storage = Inflow - Outflow
    // Delta S = Recharge - Extraction (in MCM)
    const deltaStorageMcm = Number((totalSeasonalRechargeMcm - totalSeasonalExtractionMcm).toFixed(2));

    // 4. Change in Water Table Depth (mbgl)
    // Formula: Delta Head = Delta S / (Area * Specific Yield)
    // Area = 100 sq km = 100 * 10^6 m2. Delta S in MCM = Delta S * 10^6 m3.
    // So Delta Head (m) = (Delta S in MCM) / (100 * Sy)
    const deltaHeadMeters = deltaStorageMcm / (DEFAULT_AQUIFER.basinAreaSqKm * DEFAULT_AQUIFER.specificYield);
    
    // Depth below ground: positive deltaStorage raises the water table (reduces depth in mbgl)
    let newWaterTableDepth = Number((currentState.currentWaterTable - deltaHeadMeters).toFixed(2));
    if (newWaterTableDepth < 2.0) newWaterTableDepth = 2.0; // Waterlogging cap at 2m depth

    // 5. Stage of Groundwater Extraction (Annualized projection %)
    const annualizedExtraction = totalSeasonalExtractionMcm * 4;
    const annualizedRecharge = totalSeasonalRechargeMcm * 4;
    const stageOfExtraction = Number(((annualizedExtraction / annualizedRecharge) * 100).toFixed(1));

    // 6. Water Quality (TDS & Leaching Dynamics)
    // If water table drops past 30m, deep rock minerals (Fluoride, Arsenic, high TDS) leach into borewells
    let currentTds = currentState.waterQualityTds;
    if (newWaterTableDepth > 30.0) {
      const overdrawMeters = newWaterTableDepth - 30.0;
      currentTds += overdrawMeters * 3.5; // Mineral dissolution spike
    } else {
      // Dilution during fresh recharge
      currentTds = Math.max(DEFAULT_AQUIFER.baseTdsMgL, currentTds - 8.0);
    }
    currentTds = Math.max(300, Math.round(currentTds - (pollutionReductionTds * 0.2)));

    // 7. Socio-Economic Metrics
    // Citizen Happiness depends on water availability, TDS (<500 is good), and tariffs
    let citizenHappiness = currentState.citizenHappiness * happinessModifier;
    if (newWaterTableDepth > 35.0) citizenHappiness -= 8.0; // Borewells drying up
    if (currentTds > 1000.0) citizenHappiness -= 6.0;      // Hard, unpalatable water
    if (stageOfExtraction < 85.0) citizenHappiness += 3.0; // Abundant safe water
    citizenHappiness = Math.min(100, Math.max(10, Number(citizenHappiness.toFixed(1))));

    // Food security depends on agricultural water and crop yields
    let foodSecurity = currentState.foodSecurityIndex * cropYieldModifier;
    if (agriExtraction < 8.0 && currentSeason.name === 'SUMMER') foodSecurity -= 10.0;
    foodSecurity = Math.min(100, Math.max(15, Number(foodSecurity.toFixed(1))));

    // Tax revenue replenished each season based on economic activity
    const seasonalRevenue = 15000 + (foodSecurity * 120) + (citizenHappiness * 60);
    budget = Number((budget + seasonalRevenue).toFixed(0));

    // 8. Overall Sustainability Score (0-100)
    // Weightings: 40% Aquifer Health (SOE + Water Table), 25% Water Quality, 20% Food Security, 15% Happiness
    const waterTableScore = Math.max(0, 100 - (newWaterTableDepth / DEFAULT_AQUIFER.criticalDepthMbgl) * 100);
    const soeScore = stageOfExtraction < 70 ? 100 : stageOfExtraction < 90 ? 80 : stageOfExtraction < 100 ? 55 : 20;
    const qualityScore = currentTds <= 500 ? 100 : currentTds <= 1000 ? 70 : 30;
    const sustainabilityScore = Number(
      (waterTableScore * 0.30 + soeScore * 0.30 + qualityScore * 0.15 + foodSecurity * 0.15 + citizenHappiness * 0.10).toFixed(1)
    );

    // 9. Win/Loss Condition Evaluation
    let status = 'IN_PROGRESS';
    let turnNarrative = `Turn ${currentState.turn} completed (${currentSeason.name}). Water table depth changed by ${(-deltaHeadMeters).toFixed(2)}m to ${newWaterTableDepth} mbgl.`;

    if (newWaterTableDepth >= DEFAULT_AQUIFER.criticalDepthMbgl) {
      status = 'LOST_DEPLETED';
      turnNarrative = `CRITICAL FAILURE: The aquifer has collapsed! Groundwater depth reached ${newWaterTableDepth} mbgl. Community borewells have run completely dry, triggering land subsidence and mass displacement.`;
    } else if (budget <= 0 && newWaterTableDepth > 38.0) {
      status = 'LOST_BANKRUPT';
      turnNarrative = 'ECONOMIC CRAPSE: The municipality has depleted all financial reserves while facing acute drought emergency.';
    } else if (currentState.turn >= currentState.maxTurns) {
      if (sustainabilityScore >= 75.0 && stageOfExtraction <= 90.0) {
        status = 'WON';
        turnNarrative = `VICTORY! You have established sustainable groundwater balance over the full 12-season cycle! Final Sustainability Score: ${sustainabilityScore} (Safe Aquifer Status).`;
      } else {
        status = 'COMPLETED_MODERATE';
        turnNarrative = `Missions finished. Your community survived, but the aquifer remains vulnerable (Stage of Extraction: ${stageOfExtraction}%). Aim for higher recharge investments!`;
      }
    }

    const waterTableAlarm = newWaterTableDepth >= 35.0 || stageOfExtraction > 100.0;

    return {
      ...currentState,
      turn: nextTurn,
      seasonIndex,
      season: currentSeason.name,
      seasonLabel: currentSeason.label,
      currentWaterTable: newWaterTableDepth,
      annualExtraction: annualizedExtraction,
      annualRecharge: annualizedRecharge,
      stageOfExtraction,
      waterQualityTds: currentTds,
      waterTableAlarm,
      citizenHappiness,
      foodSecurityIndex: foodSecurity,
      budget,
      sustainabilityScore,
      extractionBreakdown: {
        agriculture: Number((agriExtraction * 4).toFixed(1)),
        domestic: Number((domExtraction * 4).toFixed(1)),
        industrial: Number((indExtraction * 4).toFixed(1))
      },
      rechargeBreakdown: {
        naturalInfiltration: Number((naturalInfiltrationMcm * 4).toFixed(1)),
        rainwaterHarvesting: Number((totalRechargeAddedMcm * 0.4).toFixed(1)),
        checkDams: Number((totalRechargeAddedMcm * 0.6).toFixed(1))
      },
      enactedPolicies: activePolicies,
      turnLogs: [
        ...currentState.turnLogs,
        {
          turn: currentState.turn,
          season: currentSeason.name,
          newlyEnacted,
          deltaStorageMcm,
          deltaHeadMeters: Number((-deltaHeadMeters).toFixed(2)),
          waterTable: newWaterTableDepth,
          message: turnNarrative
        }
      ],
      status
    };
  }

  /**
   * Helper to return all available policies
   */
  static getPolicies() {
    return Object.values(POLICY_CATALOG);
  }

  /**
   * Helper to get CGWB Aquifer Status classification
   */
  static getAquiferCategory(stageOfExtraction) {
    if (stageOfExtraction < 70) return { category: 'SAFE', color: 'green', text: 'Safe Aquifer (Recharge exceeds extraction)' };
    if (stageOfExtraction <= 90) return { category: 'SEMI_CRITICAL', color: 'yellow', text: 'Semi-Critical (Extraction approaching annual replenishment)' };
    if (stageOfExtraction <= 100) return { category: 'CRITICAL', color: 'orange', text: 'Critical (Extraction matches recharge, zero buffer)' };
    return { category: 'OVER_EXPLOITED', color: 'red', text: 'Over-Exploited (Aquifer mining! Groundwater table in severe decline)' };
  }
}

module.exports = {
  SimulationEngine,
  POLICY_CATALOG,
  SEASONS,
  DEFAULT_AQUIFER
};
