// server/data/cgwbData2025.js
// Real-world Reference Groundwater Assessment Statistics (CGWB Dynamic Ground Water Resources Assessment 2025)
// Explicitly labeled with reporting source & year; distinct from real-time sensor feeds.

const CGWB_NATIONAL_SUMMARY = {
  reportTitle: "National Compilation on Dynamic Ground Water Resources of India",
  source: "Central Ground Water Board (CGWB), Ministry of Jal Shakti / PIB",
  assessmentYear: 2025,
  disclaimer: "Historical national/regional assessment figures for educational exploration; not live real-time field telemetry.",
  metrics: {
    annualGroundwaterRechargeBcm: 448.52,
    annualExtractableResourceBcm: 407.75,
    annualGroundwaterExtractionBcm: 247.22,
    nationalStageOfExtractionPct: 60.63,
    totalAssessmentUnits: 6762,
    overExploitedUnits: 730,
    criticalUnits: 217,
    semiCriticalUnits: 711,
    safeUnits: 4990,
    salineUnits: 114
  }
};

const CGWB_REGIONAL_PROFILES = [
  {
    id: 'punjab-alluvial',
    state: 'Punjab',
    zone: 'Indo-Gangetic Alluvial Plain',
    stageOfExtractionPct: 163.7,
    category: 'OVER_EXPLOITED',
    dominantDriver: 'Summer Paddy Monoculture + Unmetered Agricultural Power',
    annualRechargeBcm: 18.84,
    annualExtractionBcm: 27.80,
    keyLesson: 'High hydraulic conductivity alluvium hides depletion until water tables drop 0.5-1.0 m/year, triggering massive electricity demand and tubewell deepening.'
  },
  {
    id: 'rajasthan-arid',
    state: 'Rajasthan',
    zone: 'Hyper-Arid Desert & Hard-Rock Fractures',
    stageOfExtractionPct: 149.8,
    category: 'OVER_EXPLOITED',
    dominantDriver: 'Low Precipitation (<400 mm) + Geogenic Fluoride/Salinity',
    annualRechargeBcm: 12.15,
    annualExtractionBcm: 16.58,
    keyLesson: 'Fossil groundwater mining concentrates natural fluoride (>1.5 mg/L) and TDS; traditional Johads, Tankas, and Nutri-Millets provide resilient balance.'
  },
  {
    id: 'maharashtra-deccan',
    state: 'Maharashtra (Deccan Trap)',
    zone: 'Hard-Rock Basalt Plateau',
    stageOfExtractionPct: 54.6,
    category: 'SAFE',
    dominantDriver: 'Localized Sugarcane Pockets & High Seasonal Runoff',
    annualRechargeBcm: 32.85,
    annualExtractionBcm: 17.05,
    keyLesson: 'Basalt has very low Specific Yield (Sy 0.02-0.05): wells refill rapidly after Monsoon check dams, yet dry up within months if sugarcane is flood-irrigated.'
  },
  {
    id: 'gujarat-coastal',
    state: 'Gujarat (Saurashtra Coast)',
    zone: 'Coastal Limestone & Alluvial Belt',
    stageOfExtractionPct: 66.2,
    category: 'SEMI_CRITICAL',
    dominantDriver: 'Coastal Pumping & Saline Ingress (Ghyben-Herzberg)',
    annualRechargeBcm: 24.40,
    annualExtractionBcm: 15.22,
    keyLesson: 'Even where aggregate state SOE looks safe, localized coastal blocks face irreversible seawater intrusion unless tidal regulators and barrier recharge are maintained.'
  },
  {
    id: 'tamilnadu-hardrock',
    state: 'Tamil Nadu',
    zone: 'Crystalline Granite/Gneiss + Coastal Sediments',
    stageOfExtractionPct: 74.1,
    category: 'SEMI_CRITICAL',
    dominantDriver: 'Dense Urbanization (Chennai Sponge Deficit) & Textile Clusters',
    annualRechargeBcm: 21.12,
    annualExtractionBcm: 14.38,
    keyLesson: 'Mandatory Rooftop Rainwater Harvesting laws in Chennai markedly stabilized urban water tables compared to peer coastal metros.'
  },
  {
    id: 'assam-brahmaputra',
    state: 'Assam',
    zone: 'Brahmaputra Alluvial Floodplain',
    stageOfExtractionPct: 14.2,
    category: 'SAFE',
    dominantDriver: 'Abundant Monsoon Recharge (2,200+ mm) & Low Draft',
    annualRechargeBcm: 28.60,
    annualExtractionBcm: 3.65,
    keyLesson: 'Explains why a national SOE average (60.63%) masks acute regional disparities—abundant eastern aquifers coexist with severe western overdraft.'
  }
];

module.exports = {
  CGWB_NATIONAL_SUMMARY,
  CGWB_REGIONAL_PROFILES
};
