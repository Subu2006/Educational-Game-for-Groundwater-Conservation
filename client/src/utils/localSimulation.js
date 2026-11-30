// client/src/utils/localSimulation.js
// Deterministic guest-mode simulation engine mirroring backend hydrological formulas

const SEASONS = [
  { name: 'MONSOON', rainfallMultiplier: 2.25, agriDemandMultiplier: 0.65, label: 'Monsoon Rains (High Infiltration)' },
  { name: 'POST_MONSOON', rainfallMultiplier: 0.90, agriDemandMultiplier: 1.05, label: 'Post-Monsoon / Winter Rabi Season' },
  { name: 'SUMMER', rainfallMultiplier: 0.25, agriDemandMultiplier: 1.35, label: 'Summer Peak Evaporation & Heatwave' },
  { name: 'DROUGHT_SHOCK', rainfallMultiplier: 0.60, agriDemandMultiplier: 1.25, label: 'Dry Deficit Season (Low Rainfall Stress)' }
];

export function createGuestState(scenario = null) {
  const initialWaterTable = scenario?.initialWaterTable ?? 22.0;
  const initialTds = scenario?.initialTds ?? 430;
  const annualExtraction = scenario?.annualExtraction ?? 138;
  const annualRecharge = scenario?.annualRecharge ?? 134;
  const soe = Number(((annualExtraction / Math.max(1, annualRecharge)) * 100).toFixed(1));

  return {
    id: 'guest-session',
    mode: scenario ? 'SCENARIO' : 'SANDBOX',
    scenarioId: scenario?.id || null,
    scenarioTitle: scenario?.title || 'Open Watershed Sandbox',
    regionName: scenario?.regionName || 'Neer Valley Basin',
    aquiferType: scenario?.aquiferType || 'UNCONFINED',
    turn: 1,
    maxTurns: scenario?.targetTurns || 12,
    seasonIndex: 0,
    season: SEASONS[0].name,
    seasonLabel: SEASONS[0].label,
    aquiferParams: {
      basinAreaSqKm: 100,
      specificYield: scenario?.specificYield ?? 0.12,
      baselineRainfallMm: scenario?.baselineRainfallMm ?? 850,
      soilInfiltrationFactor: scenario?.soilInfiltrationFactor ?? 0.18,
      imperviousCoverPct: scenario?.imperviousCoverPct ?? 28,
      isCoastal: Boolean(scenario?.isCoastal),
      pollutionSourceActive: Boolean(scenario?.pollutionSourceActive),
      droughtMode: Boolean(scenario?.droughtMode)
    },
    initialWaterTable,
    currentWaterTable: initialWaterTable,
    annualExtraction,
    annualRecharge,
    baselineExtraction: annualExtraction,
    stageOfExtraction: soe,
    waterQualityTds: initialTds,
    saltwaterWedgeKm: scenario?.saltwaterWedgeKm || 0,
    citizenHappiness: 76.0,
    foodSecurityIndex: 80.0,
    budget: scenario?.initialBudget ?? 60000,
    sustainabilityScore: 68.0,
    enactedPolicies: [],
    mentorCharacter: scenario?.mentorCharacter || null,
    extractionBreakdown: {
      agriculture: Number((annualExtraction * 0.72).toFixed(1)),
      domestic: Number((annualExtraction * 0.18).toFixed(1)),
      industrial: Number((annualExtraction * 0.10).toFixed(1))
    },
    rechargeBreakdown: {
      naturalInfiltration: Number((annualRecharge * 0.75).toFixed(1)),
      rainwaterHarvesting: Number((annualRecharge * 0.10).toFixed(1)),
      checkDams: Number((annualRecharge * 0.15).toFixed(1))
    },
    turnLogs: [
      {
        turn: 1,
        season: SEASONS[0].name,
        waterTable: initialWaterTable,
        tds: initialTds,
        soe,
        sustainabilityScore: 68.0,
        message: `Guest Sandbox initialized (${scenario?.regionName || 'Neer Valley'}). Water table is ${initialWaterTable} mbgl.`
      }
    ],
    status: 'IN_PROGRESS'
  };
}

export function executeGuestTurn(currentState, selectedPolicyIds, policiesCatalog) {
  if (currentState.status !== 'IN_PROGRESS') return currentState;
  const params = currentState.aquiferParams;
  const nextTurn = currentState.turn + 1;
  const seasonIndex = currentState.turn % SEASONS.length;
  const currentSeason = SEASONS[seasonIndex];

  const byId = Object.fromEntries(policiesCatalog.map((p) => [p.id, p]));
  const prevSet = new Set(currentState.enactedPolicies || []);
  let budget = currentState.budget;
  const newlyEnacted = [];

  let agriSaved = 0;
  let domSaved = 0;
  let indSaved = 0;
  let rechargeAdded = 0;
  let tdsDrop = 0;
  let wedgePush = 0;
  let happinessMod = 1.0;
  let yieldMod = 1.0;
  let pollutionActive = params.pollutionSourceActive;

  const addSaving = (p, scale) => {
    if (!p.waterSavedMcm) return;
    const amt = p.waterSavedMcm * scale;
    if (p.category === 'AGRICULTURE') agriSaved += amt;
    else if (p.category === 'DOMESTIC') domSaved += amt;
    else if (p.category === 'INDUSTRIAL') indSaved += amt;
    else agriSaved += amt;
  };

  for (const id of new Set(selectedPolicyIds)) {
    const p = byId[id];
    if (!p || prevSet.has(id) || budget < p.cost) continue;
    budget -= p.cost;
    newlyEnacted.push(id);
    addSaving(p, 1.0);
    if (p.rechargeAddedMcm) rechargeAdded += p.rechargeAddedMcm;
    if (p.pollutionReducedTds) tdsDrop += p.pollutionReducedTds;
    if (p.saltwaterPushbackKm) wedgePush += p.saltwaterPushbackKm;
    if (p.happinessModifier) happinessMod *= p.happinessModifier;
    if (p.cropYieldModifier) yieldMod *= p.cropYieldModifier;
    if (p.clearsPollutionSource) pollutionActive = false;
  }

  for (const id of prevSet) {
    const p = byId[id];
    if (!p) continue;
    addSaving(p, 0.95);
    if (p.rechargeAddedMcm) rechargeAdded += p.rechargeAddedMcm * 0.95;
    if (p.pollutionReducedTds) tdsDrop += p.pollutionReducedTds * 0.45;
    if (p.saltwaterPushbackKm) wedgePush += p.saltwaterPushbackKm * 0.35;
    if (p.clearsPollutionSource) pollutionActive = false;
  }

  const rainMm = (params.baselineRainfallMm / 4) * currentSeason.rainfallMultiplier * (params.droughtMode ? 0.68 : 1.0);
  const natInf = 900 * (rainMm / 1000) * params.soilInfiltrationFactor;
  const artRch = (rechargeAdded / 4) * (currentSeason.name === 'SUMMER' ? 0.55 : 1.0);
  const totalRch = natInf + artRch;

  const baseAnn = currentState.baselineExtraction || 135;
  let agri = Math.max(4.5, ((baseAnn * 0.72) / 4) * currentSeason.agriDemandMultiplier - Math.min(((baseAnn * 0.72) / 4) * currentSeason.agriDemandMultiplier * 0.72, agriSaved / 4));
  let dom = Math.max(2.5, (baseAnn * 0.18) / 4 - Math.min(((baseAnn * 0.18) / 4) * 0.65, domSaved / 4));
  let ind = Math.max(1.5, (baseAnn * 0.10) / 4 - Math.min(((baseAnn * 0.10) / 4) * 0.70, indSaved / 4));
  const totalExt = agri + dom + ind;

  const deltaS = totalRch - totalExt;
  const deltaHead = deltaS / (220 * (params.specificYield || 0.12));
  const newDepth = Number(Math.min(45.0, Math.max(2.0, currentState.currentWaterTable - deltaHead)).toFixed(2));
  const soe = Number(((totalExt * 4 / Math.max(5, totalRch * 4)) * 100).toFixed(1));

  let tds = currentState.waterQualityTds;
  if (pollutionActive) tds += 42;
  if (newDepth > 30) tds += (newDepth - 30) * 3.8;
  else if (!pollutionActive && soe < 95) tds = Math.max(380, tds - 14);
  tds = Math.max(300, Math.min(3500, Math.round(tds - tdsDrop * 0.55)));

  let wedge = currentState.saltwaterWedgeKm || 0;
  if (params.isCoastal) {
    if (soe > 92 || newDepth > 22) wedge = Math.min(5.5, wedge + 0.25);
    else if (soe < 80) wedge = Math.max(0.2, wedge - 0.18);
    wedge = Number(Math.max(0.1, wedge - wedgePush * 0.45).toFixed(2));
  }

  const happiness = Math.min(100, Math.max(10, Number((currentState.citizenHappiness * happinessMod + (soe < 85 ? 3 : -2)).toFixed(1))));
  const food = Math.min(100, Math.max(20, Number((currentState.foodSecurityIndex * yieldMod).toFixed(1))));
  budget = Number((budget + 15500 + food * 115 + happiness * 60).toFixed(0));

  const wtScore = Math.max(0, 100 - (newDepth / 45) * 100);
  const soeScore = soe < 70 ? 100 : soe <= 90 ? 82 : soe <= 100 ? 55 : 22;
  const qualScore = tds <= 500 ? 100 : tds <= 800 ? 74 : 35;
  const sustainabilityScore = Number((wtScore * 0.3 + soeScore * 0.3 + qualScore * 0.15 + food * 0.15 + happiness * 0.1).toFixed(1));

  let status = 'IN_PROGRESS';
  if (newDepth >= 45) status = 'LOST_DEPLETED';
  else if (currentState.turn >= currentState.maxTurns) {
    status = sustainabilityScore >= 72 ? 'WON' : 'COMPLETED_MODERATE';
  }

  return {
    ...currentState,
    turn: nextTurn,
    seasonIndex,
    season: currentSeason.name,
    seasonLabel: currentSeason.label,
    aquiferParams: { ...params, pollutionSourceActive: pollutionActive },
    currentWaterTable: newDepth,
    annualExtraction: Number((totalExt * 4).toFixed(1)),
    annualRecharge: Number((totalRch * 4).toFixed(1)),
    stageOfExtraction: soe,
    waterQualityTds: tds,
    saltwaterWedgeKm: wedge,
    citizenHappiness: happiness,
    foodSecurityIndex: food,
    budget,
    sustainabilityScore,
    enactedPolicies: Array.from(new Set([...prevSet, ...newlyEnacted])),
    turnLogs: [
      ...(currentState.turnLogs || []),
      {
        turn: currentState.turn,
        season: currentSeason.name,
        waterTable: newDepth,
        tds,
        soe,
        sustainabilityScore,
        message: `Turn ${currentState.turn} (${currentSeason.name}): Water table moved to ${newDepth} mbgl (SOE ${soe}%, TDS ${tds} mg/L).`
      }
    ],
    status
  };
}
