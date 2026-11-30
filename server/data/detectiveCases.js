// server/data/detectiveCases.js
// Groundwater Detective Lab: Virtual Piezometer Sampling & Contamination Triangulation Cases

const DETECTIVE_CASES = [
  {
    id: 'case-udyog-plume',
    title: 'Case 01: The Crimson Well Mystery',
    difficulty: 'MEDIUM',
    region: 'Udyog Industrial Belt',
    briefing: 'Residents at Village Handpump W-4 report bitter, metallic-tasting water and skin rashes. Sample all 5 monitoring piezometers to determine hydraulic flow direction and isolate the contamination source.',
    flowDirection: 'Northwest → Southeast (Hydraulic Head drops from 18m to 11m)',
    disclaimer: 'Simplified conceptual water-quality learning diagnostic; not a substitute for certified laboratory testing.',
    wells: [
      { id: 'W1', name: 'North Orchard Piezometer', x: 18, y: 22, headM: 18.2, pH: 7.2, ecUsCm: 620, tdsMgL: 405, nitrateMgL: 18, fluorideMgL: 0.7, chlorideMgL: 85, observation: 'Clear water, mild agricultural activity nearby.' },
      { id: 'W2', name: 'Industrial Corridor Well', x: 42, y: 34, headM: 15.8, pH: 9.4, ecUsCm: 3450, tdsMgL: 2240, nitrateMgL: 28, fluorideMgL: 0.9, chlorideMgL: 640, observation: 'Faint chemical solvent odor; adjacent textile dyeing estate lacks treatment lagoon.' },
      { id: 'W3', name: 'Hilltop Borewell', x: 75, y: 20, headM: 17.9, pH: 7.4, ecUsCm: 540, tdsMgL: 350, nitrateMgL: 12, fluorideMgL: 0.6, chlorideMgL: 65, observation: 'Clean baseline recharge zone.' },
      { id: 'W4', name: 'Village Drinking Handpump', x: 64, y: 66, headM: 13.4, pH: 8.6, ecUsCm: 2150, tdsMgL: 1395, nitrateMgL: 22, fluorideMgL: 0.8, chlorideMgL: 410, observation: 'Affected community well located down-gradient of Industrial Corridor.' },
      { id: 'W5', name: 'Southern Farm Dug Well', x: 25, y: 74, headM: 15.2, pH: 7.1, ecUsCm: 780, tdsMgL: 510, nitrateMgL: 38, fluorideMgL: 0.7, chlorideMgL: 95, observation: 'Slightly elevated nutrients, but normal pH and moderate TDS.' }
    ],
    options: [
      { id: 'TEXTILE_INJECTION', label: 'Point-source alkaline textile effluent injected upstream near W2' },
      { id: 'SEAWATER_INGRESS', label: 'Coastal seawater intrusion from the southern ocean' },
      { id: 'UREA_RUNOFF', label: 'Non-point agricultural urea fertilizer leaching' },
      { id: 'GEOGENIC_FLUORIDE', label: 'Deep granitic fluoride mineral dissolution' }
    ],
    correctSource: 'TEXTILE_INJECTION',
    remediationOptions: [
      { id: 'ZLD_PHYTOREMEDIATION', label: 'Seal illegal injection wells, enforce Zero Liquid Discharge (ZLD), & deploy constructed wetland phytoremediation' },
      { id: 'DRILL_DEEPER_W4', label: 'Drill a deeper borewell directly next to W4 without stopping industrial dumping' },
      { id: 'INJECT_STORM_UNTREATED', label: 'Pump untreated monsoon road runoff straight into W2 to dilute it' }
    ],
    correctRemediation: 'ZLD_PHYTOREMEDIATION',
    explanation: 'W2 exhibits extreme pH (9.4) and TDS (2,240 mg/L) at higher hydraulic head (15.8 m) than W4 (13.4 m). Following Darcy\'s Law, the alkaline plume migrated southeast toward W4. Sealing injection wells and enforcing ZLD stops the source before remediation.'
  },
  {
    id: 'case-nitrate-farm',
    title: 'Case 02: The Silent Blue-Baby Threat',
    difficulty: 'EASY',
    region: 'Harit Intensive Farming Belt',
    briefing: 'A rural primary health center notices elevated methemoglobinemia risk in infants. Inspect the monitoring wells to pinpoint the invisible agricultural contaminant.',
    flowDirection: 'North → South toward River Valley',
    disclaimer: 'Simplified conceptual water-quality learning diagnostic; not a substitute for certified laboratory testing.',
    wells: [
      { id: 'W1', name: 'Forest Edge Control Well', x: 20, y: 18, headM: 21.0, pH: 7.3, ecUsCm: 480, tdsMgL: 310, nitrateMgL: 8, fluorideMgL: 0.5, chlorideMgL: 45, observation: 'Forested catchment with zero chemical input.' },
      { id: 'W2', name: 'Flood-Irrigated Cane Belt', x: 52, y: 30, headM: 18.6, pH: 7.0, ecUsCm: 1120, tdsMgL: 730, nitrateMgL: 118, fluorideMgL: 0.6, chlorideMgL: 110, observation: 'Heavy synthetic urea broadcasting + flood irrigation every 5 days.' },
      { id: 'W3', name: 'Dairy & Compost Pit Well', x: 76, y: 42, headM: 18.0, pH: 7.2, ecUsCm: 980, tdsMgL: 640, nitrateMgL: 76, fluorideMgL: 0.6, chlorideMgL: 95, observation: 'Unlined livestock waste runoff near shallow wellhead.' },
      { id: 'W4', name: 'School Drinking Borewell', x: 50, y: 74, headM: 14.5, pH: 7.1, ecUsCm: 1050, tdsMgL: 685, nitrateMgL: 92, fluorideMgL: 0.6, chlorideMgL: 105, observation: 'Nitrate exceeds BIS IS 10500 limit (45 mg/L) by more than double!' },
      { id: 'W5', name: 'Western Orchard Well', x: 18, y: 65, headM: 17.8, pH: 7.3, ecUsCm: 590, tdsMgL: 385, nitrateMgL: 24, fluorideMgL: 0.5, chlorideMgL: 60, observation: 'Organic mulched orchard; nitrate safely under 45 mg/L.' }
    ],
    options: [
      { id: 'UREA_RUNOFF', label: 'Non-point Nitrate leaching from over-fertilized flood irrigation & unlined manure pits' },
      { id: 'TEXTILE_INJECTION', label: 'Industrial heavy-metal solvent dumping' },
      { id: 'SEAWATER_INGRESS', label: 'Coastal saline wedge encroachment' },
      { id: 'GEOGENIC_FLUORIDE', label: 'Deep bedrock fluoride dissolution' }
    ],
    correctSource: 'UREA_RUNOFF',
    remediationOptions: [
      { id: 'PRECISION_FERTIGATION', label: 'Switch to drip fertigation, soil mulching, lined soakage pits & alternate safe water supply for infants' },
      { id: 'ADD_CHLORINE', label: 'Boil or chlorinate the water (Note: boiling actually concentrates nitrates!)' },
      { id: 'INCREASE_UREA', label: 'Pump faster from W4 to pull more water from nearby wells' }
    ],
    correctRemediation: 'PRECISION_FERTIGATION',
    explanation: 'Nitrate (NO3-) spikes to 118 mg/L (BIS limit: 45 mg/L) under flooded urea fields because excess percolating water flushes soluble nitrogen past roots. Notably, boiling water does NOT remove nitrate—it concentrates it!'
  },
  {
    id: 'case-coastal-wedge',
    title: 'Case 03: Brackish Wells by the Bay',
    difficulty: 'HARD',
    region: 'Saurashtra Coastal Strip',
    briefing: 'Coconut growers 2 km inland complain their irrigation water suddenly kills seedlings and leaves white salt crusts on soil. Diagnose the subsurface saline pattern.',
    flowDirection: 'Landward reversal due to Coastal Cone of Depression',
    disclaimer: 'Simplified conceptual water-quality learning diagnostic; not a substitute for certified laboratory testing.',
    wells: [
      { id: 'W1', name: 'Inland Upland Well (5 km)', x: 20, y: 25, headM: 16.5, pH: 7.4, ecUsCm: 640, tdsMgL: 415, nitrateMgL: 16, fluorideMgL: 0.7, chlorideMgL: 90, observation: 'Healthy freshwater head well above sea level.' },
      { id: 'W2', name: 'Mid-Belt Pump Cluster', x: 52, y: 45, headM: 1.2, pH: 7.6, ecUsCm: 2890, tdsMgL: 1880, nitrateMgL: 19, fluorideMgL: 0.8, chlorideMgL: 980, observation: '14 high-HP borewells pumping 18 hrs/day; freshwater head collapsed to 1.2m.' },
      { id: 'W3', name: 'Shoreline Piezometer (0.5 km)', x: 84, y: 65, headM: -1.8, pH: 7.9, ecUsCm: 8400, tdsMgL: 5460, nitrateMgL: 12, fluorideMgL: 0.9, chlorideMgL: 2850, observation: 'Hydraulic head dropped BELOW sea level (-1.8m); chloride surged to 2,850 mg/L!' },
      { id: 'W4', name: 'Northern Check Dam Well', x: 76, y: 20, headM: 9.4, pH: 7.3, ecUsCm: 790, tdsMgL: 515, nitrateMgL: 15, fluorideMgL: 0.6, chlorideMgL: 140, observation: 'Recharged by check dam; freshwater head holding back seawater.' },
      { id: 'W5', name: 'Southern Estuary Well', x: 40, y: 80, headM: 0.5, pH: 7.7, ecUsCm: 4200, tdsMgL: 2730, nitrateMgL: 14, fluorideMgL: 0.8, chlorideMgL: 1420, observation: 'High chloride/EC advancing inland.' }
    ],
    options: [
      { id: 'SEAWATER_INGRESS', label: 'Coastal Saltwater Intrusion triggered by negative hydraulic head along shoreline (Ghyben-Herzberg reversal)' },
      { id: 'UREA_RUNOFF', label: 'Agricultural nitrate leaching' },
      { id: 'TEXTILE_INJECTION', label: 'Alkaline dye effluent discharge' },
      { id: 'GEOGENIC_FLUORIDE', label: 'Granitic fluoride leaching' }
    ],
    correctSource: 'SEAWATER_INGRESS',
    remediationOptions: [
      { id: 'HYDRAULIC_BARRIER', label: 'Curb shoreline pumping, install drip irrigation, & inject freshwater along coastal recharge shafts to rebuild a positive hydraulic barrier' },
      { id: 'PUMP_SEAWATER_OUT', label: 'Install larger pumps on W3 to pump out salty water continuously' },
      { id: 'BUILD_DEEP_WELL_W3', label: 'Drill deeper below W3 where water is fresher' }
    ],
    correctRemediation: 'HYDRAULIC_BARRIER',
    explanation: 'Chloride (2,850 mg/L) and EC (8,400 uS/cm) spike near W3 where pumping pulled hydraulic head to -1.8 m below sea level. Per Ghyben-Herzberg, pumping deeper only accelerates saline up-coning; rebuilding freshwater head above sea level via coastal recharge barriers reverses intrusion.'
  },
  {
    id: 'case-deep-fluoride',
    title: 'Case 04: The Deep Fracture Curse',
    difficulty: 'HARD',
    region: 'Deccan Crystalline Granite Belt',
    briefing: 'Children in a drought-hit granite plateau village show mottled brown tooth enamel and joint stiffness. Analyze the piezometers to distinguish geogenic vs industrial risk.',
    flowDirection: 'Radial drawdown into deep community borewells',
    disclaimer: 'Simplified conceptual water-quality learning diagnostic; not a substitute for certified laboratory testing.',
    wells: [
      { id: 'W1', name: 'Shallow Percolation Tank Well (12m)', x: 22, y: 30, headM: 14.0, pH: 7.4, ecUsCm: 580, tdsMgL: 375, nitrateMgL: 14, fluorideMgL: 0.7, chlorideMgL: 70, observation: 'Shallow weathered zone well near restored percolation pond.' },
      { id: 'W2', name: 'Deep Fracture Borewell (85m)', x: 54, y: 50, headM: 4.5, pH: 8.5, ecUsCm: 1420, tdsMgL: 920, nitrateMgL: 16, fluorideMgL: 4.2, chlorideMgL: 155, observation: 'Drilled 85m into granite fractures after upper table fell past 34 mbgl.' },
      { id: 'W3', name: 'Temple Stepwell (20m)', x: 74, y: 28, headM: 11.8, pH: 7.5, ecUsCm: 690, tdsMgL: 450, nitrateMgL: 18, fluorideMgL: 1.1, chlorideMgL: 85, observation: 'Borderline fluoride (1.1 mg/L); moderate depth.' },
      { id: 'W4', name: 'South Deep Borewell (90m)', x: 68, y: 76, headM: 3.8, pH: 8.7, ecUsCm: 1560, tdsMgL: 1015, nitrateMgL: 15, fluorideMgL: 4.8, chlorideMgL: 170, observation: 'Extreme fluoride (4.8 mg/L vs 1.5 mg/L WHO/BIS limit); skeletal fluorosis reported.' },
      { id: 'W5', name: 'Check Dam Downstream Well (15m)', x: 28, y: 72, headM: 13.5, pH: 7.3, ecUsCm: 610, tdsMgL: 395, nitrateMgL: 12, fluorideMgL: 0.8, chlorideMgL: 75, observation: 'Diluted by monsoon recharge from check dam.' }
    ],
    options: [
      { id: 'GEOGENIC_FLUORIDE', label: 'Geogenic Fluoride Dissolution from over-pumping deep granitic fractures (>30 mbgl)' },
      { id: 'TEXTILE_INJECTION', label: 'Industrial dye wastewater contamination' },
      { id: 'UREA_RUNOFF', label: 'Fertilizer nitrate leaching' },
      { id: 'SEAWATER_INGRESS', label: 'Marine saltwater intrusion' }
    ],
    correctSource: 'GEOGENIC_FLUORIDE',
    remediationOptions: [
      { id: 'SHALLOW_RECHARGE_DEFLUORIDATION', label: 'Dilute aquifer via percolation tanks/check dams, restrict >50m pumping, & install Nalgonda/activated-alumina defluoridation for drinking supply' },
      { id: 'DRILL_TO_150M', label: 'Drill deeper to 150 meters to find cleaner rock' },
      { id: 'IGNORE_PH', label: 'Switch to flood irrigation to cool the soil' }
    ],
    correctRemediation: 'SHALLOW_RECHARGE_DEFLUORIDATION',
    explanation: 'Fluoride reaches 4.2-4.8 mg/L specifically in the deepest granite borewells (W2, W4) while shallow recharged wells (W1, W5) remain safe (<0.8 mg/L). Deeper drilling worsens fluorosis; managed aquifer dilution plus drinking-water defluoridation protects health.'
  }
];

module.exports = { DETECTIVE_CASES };
