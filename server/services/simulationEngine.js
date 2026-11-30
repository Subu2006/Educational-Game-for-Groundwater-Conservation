// server/services/simulationEngine.js
// Scientifically grounded Hydrological Groundwater Simulation Engine
// Based on Central Ground Water Board (CGWB), Darcy's Law, & Ghyben-Herzberg Principles

const { PREBUILT_SCENARIOS } = require('../data/scenariosCatalog');

const DEFAULT_AQUIFER = {
  catchmentAreaSqKm: 900,        // 900 sq km watershed catchment (realistic CGWB block scale)
  basinAreaSqKm: 220,            // 220 sq km active unconfined valley-fill aquifer storage area
  specificYield: 0.12,           // Sy = 12% (unconfined aquifer storage coefficient)
  criticalDepthMbgl: 45.0,       // Wells run dry below 45 mbgl
  optimalDepthMbgl: 12.0,        // Healthy pre-monsoon equilibrium
  baselineRainfallMm: 850,       // Annual average precipitation
  soilInfiltrationFactor: 0.18,  // Natural rainfall infiltration ratio
  baseTdsMgL: 380,               // Baseline fresh TDS (mg/L)
  deepMineralLeachFactor: 14.5   // TDS increase per meter drawn past 30 mbgl
};

/**
 * Sector action catalog with map tile assignments, costs, hydrological impacts, & scientific rationales
 */
const POLICY_CATALOG = {
  // --- Agriculture Sector ---
  AGRI_DRIP_IRRIGATION: {
    id: 'AGRI_DRIP_IRRIGATION',
    category: 'AGRICULTURE',
    tileTarget: 'FARM',
    title: 'Precision Drip & Sprinkler Micro-Irrigation',
    cost: 12000,
    waterSavedMcm: 18.5,
    cropYieldModifier: 1.12,
    description: 'Replaces conventional flood furrow irrigation with targeted root-zone emitters.',
    rationale: 'Flood irrigation wastes up to 55% of pumped water through evaporation and deep seepage. Drip delivers 90%+ water application efficiency.'
  },
  AGRI_CROP_DIVERSIFICATION: {
    id: 'AGRI_CROP_DIVERSIFICATION',
    category: 'AGRICULTURE',
    tileTarget: 'FARM',
    title: 'Crop Diversification: Millets & Pulses Shift',
    cost: 6500,
    waterSavedMcm: 22.0,
    cropYieldModifier: 0.97,
    description: 'Transition 35% of paddy/sugarcane acreage to climate-smart millets (Ragi, Bajra) and pulses.',
    rationale: 'Paddy requires 3,000-5,000 liters per kg of grain; millets require <800 liters and fix soil nitrogen naturally.'
  },
  AGRI_SOIL_MULCHING: {
    id: 'AGRI_SOIL_MULCHING',
    category: 'AGRICULTURE',
    tileTarget: 'FARM',
    title: 'Organic Mulching & Laser Land Levelling',
    cost: 4000,
    waterSavedMcm: 8.5,
    cropYieldModifier: 1.05,
    description: 'Cover farm beds with biomass residue and precision-level fields with laser scrapers.',
    rationale: 'Suppresses soil evaporation, boosts capillary root moisture, and trims irrigation cycles by 20%.'
  },
  AGRI_SOLAR_PUMP_REGULATION: {
    id: 'AGRI_SOLAR_PUMP_REGULATION',
    category: 'AGRICULTURE',
    tileTarget: 'BOREWELL',
    title: 'Smart Metering & Grid Feed-in for Solar Pumps',
    cost: 7500,
    waterSavedMcm: 13.0,
    cropYieldModifier: 1.01,
    description: 'Equip solar agricultural pumps with smart meters and buy back surplus electricity.',
    rationale: 'Unmetered free power encourages round-the-clock pumping. Grid buyback pays farmers to turn pumps OFF!'
  },

  // --- Domestic / Urban Sponge Sector ---
  DOM_LEAK_DETECTION: {
    id: 'DOM_LEAK_DETECTION',
    category: 'DOMESTIC',
    tileTarget: 'URBAN',
    title: 'Acoustic Pipe Leak Detection & Rapid Repair',
    cost: 8500,
    waterSavedMcm: 10.5,
    happinessModifier: 1.06,
    description: 'Deploy ultrasonic sensors to detect and seal underground municipal distribution ruptures.',
    rationale: 'Municipal mains commonly lose 30-40% of treated water as Non-Revenue Water (NRW) before reaching taps.'
  },
  DOM_ROOFTOP_RWH: {
    id: 'DOM_ROOFTOP_RWH',
    category: 'DOMESTIC',
    tileTarget: 'URBAN',
    title: 'Mandatory Rooftop Rainwater Harvesting (RWH)',
    cost: 11000,
    rechargeAddedMcm: 16.0,
    happinessModifier: 1.04,
    description: 'Retrofit buildings with leaf meshes, first-flush diverters, and gravel recharge pits.',
    rationale: 'Urban roofs and roads convert 80% of rain into runoff. RWH routes filtered rain straight into the unconfined aquifer.'
  },
  DOM_GREYWATER_RECYCLING: {
    id: 'DOM_GREYWATER_RECYCLING',
    category: 'DOMESTIC',
    tileTarget: 'URBAN',
    title: 'Decentralized Community Greywater Recycling',
    cost: 9500,
    waterSavedMcm: 11.5,
    happinessModifier: 1.03,
    description: 'Dual-plumbing reed bed filtration to reuse sink/shower drainage for flushing and parks.',
    rationale: 'Greywater is 60-70% of domestic wastewater and needs minimal biological filtration for non-potable reuse.'
  },
  DOM_TIERED_TARIFFS: {
    id: 'DOM_TIERED_TARIFFS',
    category: 'DOMESTIC',
    tileTarget: 'URBAN',
    title: 'Volumetric Tiered Pricing & Conservation Charter',
    cost: 3000,
    waterSavedMcm: 8.0,
    happinessModifier: 0.97,
    description: 'Subsidize lifeline water (first 100 LPCD) while pricing luxury excess consumption progressively.',
    rationale: 'Equitable block pricing safeguards basic human needs while curbing excessive lawn and car washing.'
  },
  URB_PERMEABLE_PAVERS: {
    id: 'URB_PERMEABLE_PAVERS',
    category: 'DOMESTIC',
    tileTarget: 'URBAN',
    title: 'Sponge City Permeable Pavers & Bio-Swales',
    cost: 10000,
    rechargeAddedMcm: 13.5,
    imperviousReductionPct: 22,
    happinessModifier: 1.05,
    description: 'Replace asphalt plazas with porous interlocking pavers and vegetated infiltration trenches.',
    rationale: 'Restores urban infiltration pathways, attenuating flash floods while recharging shallow wells.'
  },

  // --- Industry, Recharge & Ecosystem Restoration ---
  IND_ZERO_LIQUID_DISCHARGE: {
    id: 'IND_ZERO_LIQUID_DISCHARGE',
    category: 'INDUSTRIAL',
    tileTarget: 'FACTORY',
    title: 'Zero Liquid Discharge (ZLD) Effluent Treatment',
    cost: 15000,
    waterSavedMcm: 14.0,
    pollutionReducedTds: 160,
    clearsPollutionSource: true,
    description: 'Mandate closed-loop RO membrane recovery and evaporators in industrial estates.',
    rationale: 'Stops heavy-metal/brine plume leaching at the source and recovers 95% of industrial process water.'
  },
  IND_CHECK_DAMS_WATERSHED: {
    id: 'IND_CHECK_DAMS_WATERSHED',
    category: 'RECHARGE',
    tileTarget: 'RAVINE',
    title: 'Cascade of Check Dams, Johads & Percolation Tanks',
    cost: 13500,
    rechargeAddedMcm: 24.0,
    happinessModifier: 1.08,
    description: 'Construct masonry check dams and earthen johads across seasonal stream ravines.',
    rationale: 'Slows monsoon flash floods, promotes deep streambed percolation, and revives wells up to 3 km downstream.'
  },
  IND_INJECTION_WELLS: {
    id: 'IND_INJECTION_WELLS',
    category: 'RECHARGE',
    tileTarget: 'COAST',
    title: 'Filtered Aquifer Recharge Shafts & Coastal Barrier',
    cost: 11500,
    rechargeAddedMcm: 18.0,
    pollutionReducedTds: 55,
    saltwaterPushbackKm: 0.75,
    description: 'Drill silt-filtered recharge shafts through clay aquitards and inject freshwater coastal barriers.',
    rationale: 'Bypasses impermeable clay lenses and restores positive coastal hydraulic head per Ghyben-Herzberg equilibrium.'
  },
  ECO_WETLAND_RESTORATION: {
    id: 'ECO_WETLAND_RESTORATION',
    category: 'RECHARGE',
    tileTarget: 'WETLAND',
    title: 'Stepwell (Baoli) & Phytoremediation Wetland Revival',
    cost: 8000,
    rechargeAddedMcm: 12.0,
    pollutionReducedTds: 70,
    saltwaterPushbackKm: 0.35,
    happinessModifier: 1.07,
    description: 'Desilt traditional village ponds/baolis and plant reed phytoremediation buffers.',
    rationale: 'Wetland macrophytes biologically uptake nitrates and metals while steady pond seepage sustains local aquifers.'
  }
};

const SEASONS = [
  { name: 'MONSOON', rainfallMultiplier: 2.25, agriDemandMultiplier: 0.65, label: 'Monsoon Rains (High Infiltration)' },
  { name: 'POST_MONSOON', rainfallMultiplier: 0.90, agriDemandMultiplier: 1.05, label: 'Post-Monsoon / Winter Rabi Season' },
  { name: 'SUMMER', rainfallMultiplier: 0.25, agriDemandMultiplier: 1.35, label: 'Summer Peak Evaporation & Heatwave' },
  { name: 'DROUGHT_SHOCK', rainfallMultiplier: 0.60, agriDemandMultiplier: 1.25, label: 'Dry Deficit Season (Low Rainfall Stress)' }
];

class SimulationEngine {
  /**
   * Resolves scenario defaults from Prebuilt Catalog or Custom Scenario Payload
   */
  static resolveScenarioConfig(scenarioId, customParams = {}) {
    const preset = PREBUILT_SCENARIOS.find((s) => s.id === scenarioId);
    if (preset) {
      return {
        scenarioTitle: preset.title,
        regionName: preset.regionName,
        aquiferType: preset.aquiferType || 'UNCONFINED',
        initialWaterTable: customParams.initialWaterTable ?? preset.initialWaterTable,
        initialTds: customParams.initialTds ?? preset.initialTds ?? DEFAULT_AQUIFER.baseTdsMgL,
        initialBudget: customParams.initialBudget ?? preset.initialBudget,
        annualExtraction: customParams.annualExtraction ?? preset.annualExtraction,
        annualRecharge: customParams.annualRecharge ?? preset.annualRecharge,
        specificYield: customParams.specificYield ?? preset.specificYield ?? DEFAULT_AQUIFER.specificYield,
        baselineRainfallMm: customParams.baselineRainfallMm ?? preset.baselineRainfallMm ?? DEFAULT_AQUIFER.baselineRainfallMm,
        soilInfiltrationFactor: customParams.soilInfiltrationFactor ?? preset.soilInfiltrationFactor ?? DEFAULT_AQUIFER.soilInfiltrationFactor,
        imperviousCoverPct: customParams.imperviousCoverPct ?? preset.imperviousCoverPct ?? 25,
        isCoastal: customParams.isCoastal ?? Boolean(preset.isCoastal),
        saltwaterWedgeKm: customParams.saltwaterWedgeKm ?? (preset.saltwaterWedgeKm || 0),
        pollutionSourceActive: customParams.pollutionSourceActive ?? Boolean(preset.pollutionSourceActive),
        droughtMode: customParams.droughtMode ?? Boolean(preset.droughtMode),
        maxTurns: customParams.maxTurns ?? preset.targetTurns ?? 12,
        mentorCharacter: preset.mentorCharacter || null
      };
    }

    return {
      scenarioTitle: customParams.scenarioTitle || 'Custom Watershed Sandbox',
      regionName: customParams.regionName || 'Neer Valley Basin',
      aquiferType: customParams.aquiferType || 'UNCONFINED',
      initialWaterTable: customParams.initialWaterTable ?? 22.0,
      initialTds: customParams.initialTds ?? DEFAULT_AQUIFER.baseTdsMgL,
      initialBudget: customParams.initialBudget ?? 60000.0,
      annualExtraction: customParams.annualExtraction ?? 135.0,
      annualRecharge: customParams.annualRecharge ?? 140.0,
      specificYield: customParams.specificYield ?? DEFAULT_AQUIFER.specificYield,
      baselineRainfallMm: customParams.baselineRainfallMm ?? DEFAULT_AQUIFER.baselineRainfallMm,
      soilInfiltrationFactor: customParams.soilInfiltrationFactor ?? DEFAULT_AQUIFER.soilInfiltrationFactor,
      imperviousCoverPct: customParams.imperviousCoverPct ?? 28,
      isCoastal: Boolean(customParams.isCoastal),
      saltwaterWedgeKm: customParams.saltwaterWedgeKm || (customParams.isCoastal ? 1.8 : 0),
      pollutionSourceActive: Boolean(customParams.pollutionSourceActive),
      droughtMode: Boolean(customParams.droughtMode),
      maxTurns: customParams.maxTurns ?? 12,
      mentorCharacter: null
    };
  }

  /**
   * Initializes a new groundwater basin game state
   */
  static initializeState(options = {}) {
    const {
      mode = 'SANDBOX',
      scenarioId = null,
      customParams = {}
    } = options;

    const cfg = this.resolveScenarioConfig(scenarioId, customParams);
    const stageOfExtraction = Number(((cfg.annualExtraction / Math.max(1, cfg.annualRecharge)) * 100).toFixed(1));

    const waterTableScore = Math.max(0, 100 - (cfg.initialWaterTable / DEFAULT_AQUIFER.criticalDepthMbgl) * 100);
    const soeScore = stageOfExtraction < 70 ? 100 : stageOfExtraction <= 90 ? 80 : stageOfExtraction <= 100 ? 55 : 25;
    const qualityScore = cfg.initialTds <= 500 ? 100 : cfg.initialTds <= 1000 ? 68 : 30;
    const initialSustainability = Number(
      (waterTableScore * 0.30 + soeScore * 0.30 + qualityScore * 0.15 + 80 * 0.15 + 76 * 0.10).toFixed(1)
    );

    return {
      mode,
      scenarioId,
      scenarioTitle: cfg.scenarioTitle,
      regionName: cfg.regionName,
      aquiferType: cfg.aquiferType,
      turn: 1,
      maxTurns: cfg.maxTurns,
      seasonIndex: 0,
      season: SEASONS[0].name,
      seasonLabel: SEASONS[0].label,

      aquiferParams: {
        basinAreaSqKm: DEFAULT_AQUIFER.basinAreaSqKm,
        specificYield: cfg.specificYield,
        baselineRainfallMm: cfg.baselineRainfallMm,
        soilInfiltrationFactor: cfg.soilInfiltrationFactor,
        imperviousCoverPct: cfg.imperviousCoverPct,
        isCoastal: cfg.isCoastal,
        pollutionSourceActive: cfg.pollutionSourceActive,
        droughtMode: cfg.droughtMode
      },

      // Groundwater metrics
      initialWaterTable: cfg.initialWaterTable,
      currentWaterTable: cfg.initialWaterTable,
      annualExtraction: cfg.annualExtraction,
      annualRecharge: cfg.annualRecharge,
      baselineExtraction: cfg.annualExtraction,
      stageOfExtraction,
      waterQualityTds: cfg.initialTds,
      saltwaterWedgeKm: cfg.saltwaterWedgeKm,
      darcyVelocityMDay: Number((0.18 * (cfg.initialWaterTable / 20)).toFixed(3)),
      waterTableAlarm: cfg.initialWaterTable >= 35.0 || stageOfExtraction > 100.0,

      // Socio-economic health
      citizenHappiness: 76.0,
      foodSecurityIndex: 80.0,
      budget: cfg.initialBudget,
      sustainabilityScore: initialSustainability,
      endingTier: null,

      extractionBreakdown: {
        agriculture: Number((cfg.annualExtraction * 0.72).toFixed(1)),
        domestic: Number((cfg.annualExtraction * 0.18).toFixed(1)),
        industrial: Number((cfg.annualExtraction * 0.10).toFixed(1))
      },
      rechargeBreakdown: {
        naturalInfiltration: Number((cfg.annualRecharge * 0.75).toFixed(1)),
        rainwaterHarvesting: Number((cfg.annualRecharge * 0.10).toFixed(1)),
        checkDams: Number((cfg.annualRecharge * 0.15).toFixed(1))
      },

      enactedPolicies: [],
      tileDeployments: {},
      mentorCharacter: cfg.mentorCharacter,
      turnLogs: [
        {
          turn: 1,
          season: SEASONS[0].name,
          waterTable: cfg.initialWaterTable,
          tds: cfg.initialTds,
          soe: stageOfExtraction,
          sustainabilityScore: initialSustainability,
          message: `Mission briefed for ${cfg.regionName}. Baseline water table is ${cfg.initialWaterTable} mbgl (TDS ${cfg.initialTds} mg/L, SOE ${stageOfExtraction}%).`
        }
      ],
      status: 'IN_PROGRESS'
    };
  }

  /**
   * Simulates one turn (one agricultural/hydrological season) deterministically without double-counting
   */
  static executeTurn(currentState, selectedPolicyIds = [], options = {}) {
    if (currentState.status !== 'IN_PROGRESS') {
      return currentState;
    }

    const params = currentState.aquiferParams || DEFAULT_AQUIFER;
    const nextTurn = currentState.turn + 1;
    const seasonIndex = currentState.turn % SEASONS.length;
    const currentSeason = SEASONS[seasonIndex];

    let budget = currentState.budget;
    const previouslyEnacted = new Set(currentState.enactedPolicies || []);
    const newlyEnactedIds = [];
    const newlyEnactedTitles = [];

    let agriSavedMcm = 0;
    let domSavedMcm = 0;
    let indSavedMcm = 0;
    let totalRechargeAddedMcm = 0;
    let happinessModifier = 1.0;
    let cropYieldModifier = 1.0;
    let pollutionReductionTds = 0;
    let saltwaterPushbackKm = 0;
    let imperviousReduction = 0;
    let pollutionSourceActive = Boolean(params.pollutionSourceActive);

    const addSectorSaving = (policy, scale = 1.0) => {
      if (!policy.waterSavedMcm) return;
      const amt = policy.waterSavedMcm * scale;
      if (policy.category === 'AGRICULTURE') agriSavedMcm += amt;
      else if (policy.category === 'DOMESTIC') domSavedMcm += amt;
      else if (policy.category === 'INDUSTRIAL') indSavedMcm += amt;
      else agriSavedMcm += amt;
    };

    // 1. Apply newly enacted policies (skip duplicates or already-enacted policies)
    const uniqueSelected = Array.from(new Set(selectedPolicyIds || []));
    for (const policyId of uniqueSelected) {
      const policy = POLICY_CATALOG[policyId];
      if (!policy || previouslyEnacted.has(policyId)) continue;
      if (budget >= policy.cost) {
        budget -= policy.cost;
        newlyEnactedIds.push(policyId);
        newlyEnactedTitles.push(policy.title);

        addSectorSaving(policy, 1.0);
        if (policy.rechargeAddedMcm) totalRechargeAddedMcm += policy.rechargeAddedMcm;
        if (policy.happinessModifier) happinessModifier *= policy.happinessModifier;
        if (policy.cropYieldModifier) cropYieldModifier *= policy.cropYieldModifier;
        if (policy.pollutionReducedTds) pollutionReductionTds += policy.pollutionReducedTds;
        if (policy.saltwaterPushbackKm) saltwaterPushbackKm += policy.saltwaterPushbackKm;
        if (policy.imperviousReductionPct) imperviousReduction += policy.imperviousReductionPct;
        if (policy.clearsPollutionSource) pollutionSourceActive = false;
      }
    }

    // 2. Apply sustained steady-state infrastructure benefits from previously enacted policies
    for (const activeId of previouslyEnacted) {
      const p = POLICY_CATALOG[activeId];
      if (!p) continue;
      addSectorSaving(p, 0.95);
      if (p.rechargeAddedMcm) totalRechargeAddedMcm += p.rechargeAddedMcm * 0.95;
      if (p.pollutionReducedTds) pollutionReductionTds += p.pollutionReducedTds * 0.45;
      if (p.saltwaterPushbackKm) saltwaterPushbackKm += p.saltwaterPushbackKm * 0.35;
      if (p.clearsPollutionSource) pollutionSourceActive = false;
    }

    const activePolicies = Array.from(new Set([...previouslyEnacted, ...newlyEnactedIds]));
    const updatedImperviousPct = Math.max(10, (params.imperviousCoverPct || 25) - imperviousReduction);
    const imperviousPenalty = 1 - Math.max(0, (updatedImperviousPct - 20) * 0.005);

    // 3. Natural Hydrology for this Season (with optional drought shock)
    const droughtFactor = params.droughtMode ? 0.68 : 1.0;
    const climateModifier = options.rainfallOverrideMultiplier || 1.0;
    const seasonalRainfallMm =
      ((params.baselineRainfallMm || DEFAULT_AQUIFER.baselineRainfallMm) / 4) *
      currentSeason.rainfallMultiplier *
      droughtFactor *
      climateModifier;

    const naturalInfiltrationMcm = Number(
      (
        DEFAULT_AQUIFER.catchmentAreaSqKm *
        (seasonalRainfallMm / 1000) *
        (params.soilInfiltrationFactor || DEFAULT_AQUIFER.soilInfiltrationFactor) *
        imperviousPenalty
      ).toFixed(2)
    );

    const seasonalArtificialRechargeMcm = Number(((totalRechargeAddedMcm / 4) * (currentSeason.name === 'SUMMER' ? 0.55 : 1.0)).toFixed(2));
    const totalSeasonalRechargeMcm = Number((naturalInfiltrationMcm + seasonalArtificialRechargeMcm).toFixed(2));

    // 4. Sector Extractions (computed from stable baseline extraction with category-specific savings)
    const baseAnnual = currentState.baselineExtraction || 135.0;
    let agriExtraction = ((baseAnnual * 0.72) / 4) * currentSeason.agriDemandMultiplier;
    let domExtraction = (baseAnnual * 0.18) / 4;
    let indExtraction = (baseAnnual * 0.10) / 4;

    const agriSavings = Math.min(agriExtraction * 0.72, agriSavedMcm / 4);
    const domSavings = Math.min(domExtraction * 0.65, domSavedMcm / 4);
    const indSavings = Math.min(indExtraction * 0.70, indSavedMcm / 4);

    agriExtraction = Number(Math.max(4.5, agriExtraction - agriSavings).toFixed(2));
    domExtraction = Number(Math.max(2.5, domExtraction - domSavings).toFixed(2));
    indExtraction = Number(Math.max(1.5, indExtraction - indSavings).toFixed(2));

    const totalSeasonalExtractionMcm = Number((agriExtraction + domExtraction + indExtraction).toFixed(2));

    // 5. Water Balance: Delta S = Recharge - Extraction; Delta Head = Delta S / (Area * Sy)
    const deltaStorageMcm = Number((totalSeasonalRechargeMcm - totalSeasonalExtractionMcm).toFixed(2));
    const sy = params.specificYield || DEFAULT_AQUIFER.specificYield;
    const deltaHeadMeters = deltaStorageMcm / (DEFAULT_AQUIFER.basinAreaSqKm * sy);

    let newWaterTableDepth = Number((currentState.currentWaterTable - deltaHeadMeters).toFixed(2));
    if (newWaterTableDepth < 2.0) newWaterTableDepth = 2.0;

    // 6. Stage of Extraction (%)
    const annualizedExtraction = Number((totalSeasonalExtractionMcm * 4).toFixed(1));
    const annualizedRecharge = Number(Math.max(5.0, totalSeasonalRechargeMcm * 4).toFixed(1));
    const stageOfExtraction = Number(((annualizedExtraction / annualizedRecharge) * 100).toFixed(1));

    // 7. Coastal Ghyben-Herzberg Saltwater Wedge & Water Quality (TDS)
    let saltwaterWedgeKm = currentState.saltwaterWedgeKm || 0;
    let currentTds = currentState.waterQualityTds;

    if (params.isCoastal) {
      if (stageOfExtraction > 92 || newWaterTableDepth > 22) {
        saltwaterWedgeKm = Number(Math.min(5.5, saltwaterWedgeKm + 0.25).toFixed(2));
      } else if (stageOfExtraction < 80) {
        saltwaterWedgeKm = Number(Math.max(0.2, saltwaterWedgeKm - 0.18).toFixed(2));
      }
      saltwaterWedgeKm = Number(Math.max(0.1, saltwaterWedgeKm - saltwaterPushbackKm * 0.45).toFixed(2));
      if (saltwaterWedgeKm > 1.8) {
        currentTds += (saltwaterWedgeKm - 1.5) * 45;
      }
    }

    if (pollutionSourceActive) {
      currentTds += 42; // Active untreated industrial plume continues leaching
    }
    if (newWaterTableDepth > 30.0) {
      currentTds += (newWaterTableDepth - 30.0) * 3.8; // Deep fracture mineral dissolution
    } else if (!pollutionSourceActive && stageOfExtraction < 95) {
      currentTds = Math.max(DEFAULT_AQUIFER.baseTdsMgL, currentTds - 14.0);
    }
    currentTds = Math.max(300, Math.min(3500, Math.round(currentTds - pollutionReductionTds * 0.55)));

    // 8. Socio-Economic Metrics
    let citizenHappiness = currentState.citizenHappiness * happinessModifier;
    if (newWaterTableDepth > 35.0) citizenHappiness -= 6.5;
    if (currentTds > 900.0) citizenHappiness -= 5.0;
    if (stageOfExtraction < 85.0 && currentTds < 600) citizenHappiness += 3.5;
    citizenHappiness = Math.min(100, Math.max(10, Number(citizenHappiness.toFixed(1))));

    let foodSecurity = currentState.foodSecurityIndex * cropYieldModifier;
    if (agriExtraction < 7.0 && currentSeason.name === 'SUMMER' && !previouslyEnacted.has('AGRI_DRIP_IRRIGATION')) {
      foodSecurity -= 7.5;
    } else if (previouslyEnacted.has('AGRI_DRIP_IRRIGATION') || newlyEnactedIds.includes('AGRI_DRIP_IRRIGATION')) {
      foodSecurity += 1.5;
    }
    foodSecurity = Math.min(100, Math.max(20, Number(foodSecurity.toFixed(1))));

    const seasonalRevenue = 15500 + foodSecurity * 115 + citizenHappiness * 60;
    budget = Number((budget + seasonalRevenue).toFixed(0));

    // 9. Overall Sustainability Score (0-100)
    const waterTableScore = Math.max(0, 100 - (newWaterTableDepth / DEFAULT_AQUIFER.criticalDepthMbgl) * 100);
    const soeScore = stageOfExtraction < 70 ? 100 : stageOfExtraction <= 90 ? 82 : stageOfExtraction <= 100 ? 55 : 22;
    const qualityScore = currentTds <= 500 ? 100 : currentTds <= 800 ? 74 : currentTds <= 1200 ? 45 : 20;
    const coastalPenalty = params.isCoastal && saltwaterWedgeKm > 1.5 ? 10 : 0;

    const sustainabilityScore = Number(
      Math.max(
        0,
        waterTableScore * 0.30 +
          soeScore * 0.30 +
          qualityScore * 0.15 +
          foodSecurity * 0.15 +
          citizenHappiness * 0.10 -
          coastalPenalty
      ).toFixed(1)
    );

    // 10. Win/Loss Condition & 4 Blueprint Endings
    let status = 'IN_PROGRESS';
    let endingTier = null;
    let turnNarrative = `Turn ${currentState.turn} (${currentSeason.name}): Water table shifted by ${(-deltaHeadMeters).toFixed(2)}m to ${newWaterTableDepth} mbgl (SOE ${stageOfExtraction}%, TDS ${currentTds} mg/L).`;

    if (newWaterTableDepth >= DEFAULT_AQUIFER.criticalDepthMbgl) {
      newWaterTableDepth = DEFAULT_AQUIFER.criticalDepthMbgl;
      status = 'LOST_DEPLETED';
      endingTier = 'GROUNDWATER_CRISIS';
      turnNarrative = `CRITICAL FAILURE: Aquifer depleted to ${newWaterTableDepth} mbgl! Community borewells ran dry, causing severe land subsidence.`;
    } else if (budget <= 0 && newWaterTableDepth > 38.0) {
      status = 'LOST_BANKRUPT';
      endingTier = 'GROUNDWATER_CRISIS';
      turnNarrative = 'ECONOMIC COLLAPSE: Municipal reserves exhausted during an acute groundwater emergency.';
    } else if (currentState.turn >= currentState.maxTurns) {
      if (sustainabilityScore >= 84.0 && stageOfExtraction <= 80.0 && currentTds <= 550) {
        status = 'WON';
        endingTier = 'WATER_CONSERVATION_EXCELLENCE';
        turnNarrative = `EXCELLENCE ACHIEVED! Neer Valley thrived with ${sustainabilityScore}/100 sustainability, ${stageOfExtraction}% SOE, and crystal-clean ${currentTds} mg/L groundwater!`;
      } else if (sustainabilityScore >= 72.0 && stageOfExtraction <= 95.0) {
        status = 'WON';
        endingTier = 'SUSTAINABLE_COMMUNITY';
        turnNarrative = `VICTORY! You established sustainable groundwater balance over ${currentState.maxTurns} seasons (Score: ${sustainabilityScore}/100).`;
      } else if (sustainabilityScore >= 55.0) {
        status = 'COMPLETED_MODERATE';
        endingTier = 'PARTIAL_RECOVERY';
        turnNarrative = `PARTIAL RECOVERY: The community survived, though the aquifer remains stressed (SOE ${stageOfExtraction}%, TDS ${currentTds} mg/L).`;
      } else {
        status = 'COMPLETED_CRISIS';
        endingTier = 'GROUNDWATER_CRISIS';
        turnNarrative = `GROUNDWATER CRISIS: By Turn ${currentState.maxTurns}, chronic overdraft left the basin vulnerable. Replay with stronger recharge and drip policies!`;
      }
    }

    const waterTableAlarm = newWaterTableDepth >= 35.0 || stageOfExtraction > 100.0;
    const tileDeployments = { ...(currentState.tileDeployments || {}) };
    newlyEnactedIds.forEach((pid) => {
      const p = POLICY_CATALOG[pid];
      if (p) {
        tileDeployments[pid] = {
          tileTarget: p.tileTarget,
          turnEnacted: currentState.turn
        };
      }
    });

    return {
      ...currentState,
      turn: nextTurn,
      seasonIndex,
      season: currentSeason.name,
      seasonLabel: currentSeason.label,
      aquiferParams: {
        ...params,
        imperviousCoverPct: updatedImperviousPct,
        pollutionSourceActive
      },
      currentWaterTable: newWaterTableDepth,
      annualExtraction: annualizedExtraction,
      annualRecharge: annualizedRecharge,
      stageOfExtraction,
      waterQualityTds: currentTds,
      saltwaterWedgeKm,
      darcyVelocityMDay: Number((0.18 * (newWaterTableDepth / 20)).toFixed(3)),
      waterTableAlarm,
      citizenHappiness,
      foodSecurityIndex: foodSecurity,
      budget,
      sustainabilityScore,
      endingTier,
      extractionBreakdown: {
        agriculture: Number((agriExtraction * 4).toFixed(1)),
        domestic: Number((domExtraction * 4).toFixed(1)),
        industrial: Number((indExtraction * 4).toFixed(1))
      },
      rechargeBreakdown: {
        naturalInfiltration: Number((naturalInfiltrationMcm * 4).toFixed(1)),
        rainwaterHarvesting: Number((seasonalArtificialRechargeMcm * 1.6).toFixed(1)),
        checkDams: Number((seasonalArtificialRechargeMcm * 2.4).toFixed(1))
      },
      enactedPolicies: activePolicies,
      tileDeployments,
      turnLogs: [
        ...(currentState.turnLogs || []),
        {
          turn: currentState.turn,
          season: currentSeason.name,
          newlyEnacted: newlyEnactedTitles,
          deltaStorageMcm,
          deltaHeadMeters: Number((-deltaHeadMeters).toFixed(2)),
          waterTable: newWaterTableDepth,
          tds: currentTds,
          soe: stageOfExtraction,
          sustainabilityScore,
          message: turnNarrative
        }
      ],
      status
    };
  }

  /**
   * "See the Future" (Future Vision Mode): simulates +1, +5, +10, +20 year trajectories
   * Returns deterministic scenario comparison (Business As Usual vs Current Strategy).
   * Explicitly tagged as simulated scenario projections, not real-world forecasts.
   */
  static projectFuture(currentState, horizonsYears = [1, 5, 10, 20]) {
    const runProjection = (policies) => {
      let sim = {
        ...currentState,
        status: 'IN_PROGRESS',
        maxTurns: currentState.turn + 100,
        enactedPolicies: [...policies],
        turnLogs: []
      };
      const snapshots = {};
      const maxYears = Math.max(...horizonsYears);
      for (let yr = 1; yr <= maxYears; yr++) {
        for (let s = 0; s < 4; s++) {
          if (sim.status === 'IN_PROGRESS') {
            sim = this.executeTurn(sim, []);
          }
        }
        if (horizonsYears.includes(yr)) {
          snapshots[yr] = {
            year: yr,
            waterTableMbgl: sim.currentWaterTable,
            stageOfExtraction: sim.stageOfExtraction,
            waterQualityTds: sim.waterQualityTds,
            sustainabilityScore: sim.sustainabilityScore,
            saltwaterWedgeKm: sim.saltwaterWedgeKm || 0,
            collapsed: sim.status.startsWith('LOST')
          };
        }
      }
      return snapshots;
    };

    const baselineBau = runProjection([]);
    const withCurrentPolicies = runProjection(currentState.enactedPolicies || []);

    return {
      disclaimer: 'Simulated educational scenario projections assuming current policy mix; not a real-world hydrological forecast.',
      horizons: horizonsYears.map((yr) => ({
        year: yr,
        businessAsUsual: baselineBau[yr],
        currentStrategy: withCurrentPolicies[yr]
      }))
    };
  }

  /**
   * Authoritative Server-Side Shared Basin Multiplayer Turn (Socket.IO)
   */
  static executeSharedBasinRound(basinState, playerDecisions = []) {
    const baseDepth = basinState.communityWaterTable || 22.0;
    let totalExtractionDelta = 0;
    let totalRechargeDelta = 0;
    let pollutionDelta = 0;

    const results = playerDecisions.map((d) => {
      const action = d.action || 'BALANCED';
      let ext = 0;
      let rch = 0;
      let pol = 0;
      let scoreChange = 0;

      if (action === 'CONSERVE_MAR') {
        ext = -2.2;
        rch = 3.0;
        pol = -20;
        scoreChange = 14;
      } else if (action === 'DRIP_EFFICIENT') {
        ext = -2.8;
        rch = 0.8;
        pol = -5;
        scoreChange = 12;
      } else if (action === 'ZLD_TREATMENT') {
        ext = -1.2;
        rch = 1.0;
        pol = -65;
        scoreChange = 15;
      } else if (action === 'OVER_PUMP') {
        ext = 3.8;
        rch = 0;
        pol = 35;
        scoreChange = -8;
      } else {
        ext = 0.4;
        rch = 0.5;
        scoreChange = 3;
      }

      totalExtractionDelta += ext;
      totalRechargeDelta += rch;
      pollutionDelta += pol;

      return {
        ...d,
        scoreChange,
        contributionSummary: `Ext ${ext >= 0 ? '+' : ''}${ext} MCM, Rch +${rch} MCM`
      };
    });

    const crisisPenalty = basinState.currentCrisis ? 1.15 : 0;
    const netStorage = totalRechargeDelta - totalExtractionDelta - crisisPenalty;
    const deltaHead = netStorage / 6.0;
    const nextWaterTable = Number(Math.min(46, Math.max(4, baseDepth - deltaHead)).toFixed(2));
    const nextTds = Math.max(320, Math.min(2500, Math.round((basinState.communityTds || 480) + pollutionDelta)));
    const nextSoe = Number(Math.max(40, Math.min(180, (basinState.communitySoe || 92) + (totalExtractionDelta - totalRechargeDelta) * 3.5)).toFixed(1));

    return {
      communityWaterTable: nextWaterTable,
      communityTds: nextTds,
      communitySoe: nextSoe,
      netStorageMcm: Number(netStorage.toFixed(2)),
      playerResults: results
    };
  }

  static getPolicies() {
    return Object.values(POLICY_CATALOG);
  }

  /**
   * 1-3 Golden Dewdrop Star evaluator (integrated from AquaQuest HydroEngine)
   */
  static evaluateMissionOutcome(state = {}) {
    const soe = Number(state.stageOfExtraction ?? 100);
    const depth = Number(state.currentWaterTable ?? 30);
    const score = Number(state.sustainabilityScore ?? 50);
    const won = state.status === 'WON';

    let stars = 1;
    let tier = 'Developing Guardian';
    if (won && soe <= 75 && depth <= 22 && score >= 82) {
      stars = 3;
      tier = 'Golden Dewdrop Master';
    } else if (won || (soe <= 85 && score >= 70)) {
      stars = 2;
      tier = 'Resilient Basin Steward';
    } else if (String(state.status || '').startsWith('LOST')) {
      stars = 0;
      tier = 'Aquifer Stressed — Retry Strategy';
    }

    return {
      stars,
      maxStars: 3,
      tier,
      cgwbClassification: this.getAquiferCategory(soe).category
    };
  }

  /**
   * BIS 1172 / AquaQuest Rainwater Harvesting + Tank Sizing utility
   */
  static calculateRainwaterHarvesting({
    roofAreaM2 = 120,
    rainfallMm = 850,
    surfaceType = 'CONCRETE',
    runoffCoefficient = null,
    dailyHouseholdDemandLitres = 540
  } = {}) {
    const coeffMap = { CONCRETE: 0.85, GI_SHEET: 0.90, METAL: 0.90, TILES: 0.75, PAVER: 0.50 };
    const coeff = Number(runoffCoefficient) || coeffMap[String(surfaceType).toUpperCase()] || 0.85;
    const annualHarvestLitres = Math.round(Number(roofAreaM2) * (Number(rainfallMm) / 1000) * coeff * 1000);
    const recommendedTankLitres = Math.max(
      2000,
      Math.round(Math.min(annualHarvestLitres * 0.20, Number(dailyHouseholdDemandLitres) * 30) / 500) * 500
    );
    const householdDaysSupported = Number((annualHarvestLitres / Math.max(1, Number(dailyHouseholdDemandLitres))).toFixed(1));
    const tankDaysReserve = Number((recommendedTankLitres / Math.max(1, Number(dailyHouseholdDemandLitres))).toFixed(1));

    return {
      roofAreaM2: Number(roofAreaM2),
      rainfallMm: Number(rainfallMm),
      runoffCoefficient: coeff,
      harvestableLitres: annualHarvestLitres,
      recommendedTankLitres,
      householdDaysSupported,
      tankDaysReserve
    };
  }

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
