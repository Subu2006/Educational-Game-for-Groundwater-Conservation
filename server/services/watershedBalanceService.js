// server/services/watershedBalanceService.js
// Scientific Volumetric Water Balance, Crop Draft, WQI & 5-Pillar Sustainability Engine
// Integrated from Jalrakshakk hydrology modules with mass conservation guarantees

const SOIL_CHARACTERISTICS = {
  SANDY_LOAM: { name: 'Sandy Loam', runoffCoeff: 0.20, infiltrationCoeff: 0.55, evaporationCoeff: 0.25 },
  ALLUVIAL: { name: 'Alluvial Soil', runoffCoeff: 0.30, infiltrationCoeff: 0.45, evaporationCoeff: 0.25 },
  BLACK_COTTON: { name: 'Black Cotton / Vertisol', runoffCoeff: 0.45, infiltrationCoeff: 0.25, evaporationCoeff: 0.30 },
  HARD_ROCK: { name: 'Hard Rock / Deccan Basalt', runoffCoeff: 0.40, infiltrationCoeff: 0.35, evaporationCoeff: 0.25 },
  CLAYEY: { name: 'Heavy Clay', runoffCoeff: 0.55, infiltrationCoeff: 0.20, evaporationCoeff: 0.25 }
};

const SLOPE_MODIFIERS = {
  FLAT: { runoffMult: 0.85, infilMult: 1.15 },
  MODERATE: { runoffMult: 1.00, infilMult: 1.00 },
  STEEP: { runoffMult: 1.25, infilMult: 0.75 }
};

const CROP_WATER_REQUIREMENTS = {
  SUGARCANE: { name: 'Sugarcane', waterRequirementM3PerHa: 18000, category: 'Water-Intensive Cash Crop' },
  PADDY: { name: 'Paddy Rice', waterRequirementM3PerHa: 12000, category: 'Water-Intensive Cereal' },
  WHEAT: { name: 'Wheat', waterRequirementM3PerHa: 4500, category: 'Moderate Cereal' },
  VEGETABLES: { name: 'Vegetables & Horticulture', waterRequirementM3PerHa: 3800, category: 'High-Value Horticultural' },
  PULSES: { name: 'Pulses (Gram / Pigeonpea)', waterRequirementM3PerHa: 2200, category: 'Low-Water Legume' },
  MILLETS: { name: 'Millets (Jowar / Bajra / Ragi)', waterRequirementM3PerHa: 1800, category: 'Climate-Resilient Low-Water Crop' }
};

const IRRIGATION_EFFICIENCIES = {
  FLOOD: { name: 'Traditional Flood Irrigation', fieldEfficiency: 0.45, savingsFactor: 0.00 },
  SPRINKLER: { name: 'Sprinkler Irrigation', fieldEfficiency: 0.75, savingsFactor: 0.30 },
  DRIP: { name: 'Drip / Micro-Irrigation', fieldEfficiency: 0.90, savingsFactor: 0.48 }
};

const INTERVENTION_SPECS = {
  CHECK_DAM: { captureCapacityM3: 6000, rechargeEfficiency: 0.75 },
  PERCOLATION_TANK: { captureCapacityM3: 25000, rechargeEfficiency: 0.80 },
  FARM_POND: { captureCapacityM3: 3000, rechargeEfficiency: 0.70 },
  ROOFTOP_RWH: { captureCapacityM3: 75, rechargeEfficiency: 0.85 }
};

function calculateVolumetricWaterBalance(inputs = {}) {
  const {
    season = 'Monsoon',
    catchmentAreaM2 = 5000000,
    soilType = 'HARD_ROCK',
    slope = 'MODERATE',
    rainfallMm = 700,
    initialStorageM3 = 500000,
    maxCapacityM3 = 1000000,
    population = 4000,
    perCapitaLpcd = 55,
    simulationDays = 90,
    crops = [{ crop: 'WHEAT', hectares: 120 }, { crop: 'MILLETS', hectares: 80 }],
    irrigationMethod = 'DRIP',
    interventions = { checkDamsCount: 2, percolationTanksCount: 1, farmPondsCount: 4, rooftopRWHUnits: 45 },
    initialWQI = 75,
    chemicalIntensity = 'MODERATE',
    wastewaterManagement = 'SOAK_PITS',
    organicFarming = false,
    bioFiltersActive = true,
    industrialExtractionM3 = 0
  } = inputs;

  // 1. Rainfall Partitioning (Mass Conservation: runoff + infiltration + evap = 1.0)
  const soil = SOIL_CHARACTERISTICS[String(soilType).toUpperCase()] || SOIL_CHARACTERISTICS.HARD_ROCK;
  const slopeMod = SLOPE_MODIFIERS[String(slope).toUpperCase()] || SLOPE_MODIFIERS.MODERATE;
  const safeCatchment = Math.max(1000, Number(catchmentAreaM2) || 5000000);
  const safeRain = Math.max(0, Number(rainfallMm) || 0);

  const totalRainM3 = (safeRain * safeCatchment) / 1000;
  const rawRun = soil.runoffCoeff * slopeMod.runoffMult;
  const rawInf = soil.infiltrationCoeff * slopeMod.infilMult;
  const rawEvp = soil.evaporationCoeff;
  const denom = rawRun + rawInf + rawEvp;

  const runoffCoeff = +(rawRun / denom).toFixed(4);
  const infiltrationCoeff = +(rawInf / denom).toFixed(4);
  const evaporationCoeff = +(1 - runoffCoeff - infiltrationCoeff).toFixed(4);

  const runoffVolumeM3 = +(totalRainM3 * runoffCoeff).toFixed(2);
  const infiltrationVolumeM3 = +(totalRainM3 * infiltrationCoeff).toFixed(2);
  const evaporativeLossesM3 = +(totalRainM3 - runoffVolumeM3 - infiltrationVolumeM3).toFixed(2);

  // 2. Natural & Artificial Recharge
  const naturalRechargeM3 = +(infiltrationVolumeM3 * 0.50).toFixed(2);
  const cd = Math.max(0, parseInt(interventions.checkDamsCount || 0, 10));
  const pt = Math.max(0, parseInt(interventions.percolationTanksCount || 0, 10));
  const fp = Math.max(0, parseInt(interventions.farmPondsCount || 0, 10));
  const rw = Math.max(0, parseInt(interventions.rooftopRWHUnits || 0, 10));

  const captureCapM3 =
    cd * INTERVENTION_SPECS.CHECK_DAM.captureCapacityM3 +
    pt * INTERVENTION_SPECS.PERCOLATION_TANK.captureCapacityM3 +
    fp * INTERVENTION_SPECS.FARM_POND.captureCapacityM3 +
    rw * INTERVENTION_SPECS.ROOFTOP_RWH.captureCapacityM3;

  const runoffCapturedM3 = Math.min(runoffVolumeM3, captureCapM3);
  const weightedEff = captureCapM3 > 0
    ? (cd * INTERVENTION_SPECS.CHECK_DAM.captureCapacityM3 * INTERVENTION_SPECS.CHECK_DAM.rechargeEfficiency +
       pt * INTERVENTION_SPECS.PERCOLATION_TANK.captureCapacityM3 * INTERVENTION_SPECS.PERCOLATION_TANK.rechargeEfficiency +
       fp * INTERVENTION_SPECS.FARM_POND.captureCapacityM3 * INTERVENTION_SPECS.FARM_POND.rechargeEfficiency +
       rw * INTERVENTION_SPECS.ROOFTOP_RWH.captureCapacityM3 * INTERVENTION_SPECS.ROOFTOP_RWH.rechargeEfficiency) / captureCapM3
    : 0.75;

  const artificialRechargeM3 = +(runoffCapturedM3 * weightedEff).toFixed(2);
  const totalRechargeM3 = +(naturalRechargeM3 + artificialRechargeM3).toFixed(2);

  // 3. Crop & Domestic Extraction
  const methodKey = String(irrigationMethod).toUpperCase();
  const method = IRRIGATION_EFFICIENCIES[methodKey] || IRRIGATION_EFFICIENCIES.FLOOD;
  let baselineAgriM3 = 0;
  const cropBreakdown = (Array.isArray(crops) ? crops : []).map((c) => {
    const spec = CROP_WATER_REQUIREMENTS[String(c.crop || 'MILLETS').toUpperCase()] || CROP_WATER_REQUIREMENTS.MILLETS;
    const ha = Math.max(0, Number(c.hectares) || 0);
    const base = ha * spec.waterRequirementM3PerHa;
    baselineAgriM3 += base;
    return {
      crop: spec.name,
      hectares: ha,
      baselineDemandM3: +base.toFixed(2),
      actualExtractionM3: +(base * (1 - method.savingsFactor)).toFixed(2)
    };
  });

  const agriculturalExtractionM3 = +(baselineAgriM3 * (1 - method.savingsFactor)).toFixed(2);
  const waterSavingsM3 = +(baselineAgriM3 * method.savingsFactor).toFixed(2);
  const domesticExtractionM3 = +((Math.max(0, Number(population)) * Math.max(20, Number(perCapitaLpcd)) * Math.max(1, Number(simulationDays))) / 1000).toFixed(2);
  const indM3 = Math.max(0, Number(industrialExtractionM3) || 0);
  const totalExtractionM3 = +(agriculturalExtractionM3 + domesticExtractionM3 + indM3).toFixed(2);

  // 4. Aquifer Mass Balance State
  const maxCap = Math.max(10000, Number(maxCapacityM3) || 1000000);
  const validInit = Math.min(maxCap, Math.max(0, Number(initialStorageM3) || 500000));
  const naturalDischargeM3 = +(validInit * 0.03).toFixed(2);
  const tentative = validInit + totalRechargeM3 - totalExtractionM3 - naturalDischargeM3;
  const finalStorageM3 = +Math.max(0, Math.min(maxCap, tentative)).toFixed(2);
  const storagePercentage = +((finalStorageM3 / maxCap) * 100).toFixed(2);
  const stageOfExtractionPct = totalRechargeM3 > 0 ? +((totalExtractionM3 / totalRechargeM3) * 100).toFixed(1) : 200;

  // 5. Educational Water Quality Index (WQI 0..100)
  let wqi = Math.max(0, Math.min(100, Number(initialWQI) || 75));
  const chemMap = { LOW: -1.5, MODERATE: -4.0, HIGH: -8.5 };
  wqi += organicFarming ? 1.5 : chemMap[String(chemicalIntensity).toUpperCase()] ?? -4.0;
  const sewMap = { UNTREATED: -7.0, PARTIAL: -3.5, SOAK_PITS: -0.5, TREATMENT: 2.0 };
  wqi += sewMap[String(wastewaterManagement).toUpperCase()] ?? -0.5;
  wqi += Math.min(6.0, (totalRechargeM3 / maxCap) * 6.0);
  if (storagePercentage < 25) wqi -= ((25 - storagePercentage) / 100) * 20;
  if (bioFiltersActive) wqi += 3.5;
  const finalWQI = +Math.max(0, Math.min(100, wqi)).toFixed(2);

  // 6. 5-Pillar Sustainability Score (0..100)
  const pAquifer = storagePercentage >= 50 && storagePercentage <= 85 ? 30 : storagePercentage > 85 ? 27 : storagePercentage >= 35 ? 20 : storagePercentage >= 20 ? 10 : 2;
  const rRatio = totalExtractionM3 > 0 ? totalRechargeM3 / totalExtractionM3 : 2.0;
  const pBalance = rRatio >= 1.2 ? 25 : rRatio >= 1.0 ? 22 : rRatio >= 0.75 ? 15 : rRatio >= 0.5 ? 8 : 2;
  const pIrrig = methodKey === 'DRIP' ? 20 : methodKey === 'SPRINKLER' ? 14 : 6;
  const pCons = artificialRechargeM3 > 30000 ? 15 : artificialRechargeM3 > 10000 ? 11 : artificialRechargeM3 > 0 ? 7 : 2;
  const pWqi = +((finalWQI / 100) * 10).toFixed(1);
  const sustainabilityScore = +Math.min(100, pAquifer + pBalance + pIrrig + pCons + pWqi).toFixed(1);

  const cgwbCategory = stageOfExtractionPct > 100 || storagePercentage < 20
    ? 'OVER_EXPLOITED'
    : stageOfExtractionPct > 90 || storagePercentage < 40
    ? 'CRITICAL'
    : stageOfExtractionPct > 70 || storagePercentage < 70
    ? 'SEMI_CRITICAL'
    : 'SAFE';

  const observations = [];
  if (finalStorageM3 > validInit) observations.push(`Positive accretion: aquifer storage increased by +${Math.round(finalStorageM3 - validInit).toLocaleString()} m³.`);
  else observations.push(`Storage deficit: drawdown reduced storage by ${Math.round(validInit - finalStorageM3).toLocaleString()} m³.`);
  if (methodKey === 'FLOOD') observations.push('Flood irrigation loses ~55% water to evaporation; switching to Drip saves 48% draft.');
  if (artificialRechargeM3 > 0) observations.push(`Conservation structures harvested ${Math.round(runoffCapturedM3).toLocaleString()} m³ of monsoon runoff.`);

  return {
    season,
    disclaimer: 'Educational simulation values grounded in CGWB mass-balance principles; not field sensor telemetry.',
    rainfall: { totalVolumeM3: +totalRainM3.toFixed(2), runoffVolumeM3, infiltrationVolumeM3, evaporativeLossesM3, runoffCoeff, infiltrationCoeff, evaporationCoeff, soilName: soil.name },
    recharge: { naturalRechargeM3, artificialRechargeM3, totalRechargeM3, runoffCapturedM3 },
    extraction: { agriculturalExtractionM3, domesticExtractionM3, industrialExtractionM3: indM3, totalExtractionM3, waterSavingsM3, irrigationMethod: method.name, cropBreakdown },
    aquiferState: { initialStorageM3: validInit, finalStorageM3, maxCapacityM3: maxCap, naturalDischargeM3, storagePercentage, stageOfExtractionPct, cgwbCategory },
    waterQuality: { initialWQI, finalWQI },
    sustainability: { totalScore: sustainabilityScore, breakdown: { pAquifer, pBalance, pIrrig, pCons, pWqi } },
    observations
  };
}

module.exports = {
  calculateVolumetricWaterBalance,
  CROP_WATER_REQUIREMENTS,
  SOIL_CHARACTERISTICS
};
