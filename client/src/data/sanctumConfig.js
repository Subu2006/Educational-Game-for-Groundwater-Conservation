// client/src/data/sanctumConfig.js
// Story Waves, Valley Landmarks, Interventions & Real-World Societal Micro-Stories for PRANA: Living Oasis

export const VALLEY_LANDMARKS = [
  {
    id: 'johad',
    name: 'Hill Stream Johad & Check Dam',
    shortLabel: 'Check Dam',
    cost: 35,
    upgradeCost: 45,
    x: 158,
    y: 320,
    rechargePerSec: 1.4,
    litersPerLevel: 185000,
    color: '#38bdf8',
    tagline: 'Slows monsoon flash floods & traps silt-free recharge pools.',
    scienceNote: 'Cascading earthen johads reduce runoff velocity so stormwater infiltrates fractured rock into village wells.'
  },
  {
    id: 'baoli',
    name: 'Sacred Baoli Stepwell & Percolation Ring',
    shortLabel: 'Stepwell RWH',
    cost: 40,
    upgradeCost: 50,
    x: 342,
    y: 332,
    rechargePerSec: 1.7,
    litersPerLevel: 210000,
    color: '#2dd4bf',
    tagline: 'Restores ancient heritage aquifers & shelters dry-season drinking supply.',
    scienceNote: 'Indian stepwells act as deep recharge cisterns connecting community stewardship directly to the phreatic zone.'
  },
  {
    id: 'rooftop',
    name: 'Surya Nagar Rooftop RWH & Metered Taps',
    shortLabel: 'Rooftop RWH',
    cost: 35,
    upgradeCost: 45,
    x: 522,
    y: 318,
    rechargePerSec: 1.3,
    litersPerLevel: 145000,
    color: '#60a5fa',
    tagline: 'Routes clean roof rain through first-flush sand filters into backyard pits.',
    scienceNote: 'A 150 m² concrete roof in 850 mm rainfall harvests ~108,375 Liters annually with first-flush filtration.'
  },
  {
    id: 'drip',
    name: 'Harit Terraces: Precision Drip & Millets',
    shortLabel: 'Drip & Millets',
    cost: 42,
    upgradeCost: 52,
    x: 695,
    y: 330,
    rechargePerSec: 1.6,
    litersPerLevel: 320000,
    color: '#34d399',
    tagline: 'Cuts agricultural overdraft by 70% while blooming lush golden millets.',
    scienceNote: 'Shifting just 35% of flood-irrigated paddy to drip-fed millets cuts farm draft from 4,000 L/kg down to <800 L/kg.'
  },
  {
    id: 'biofilter',
    name: 'Reed-Bed Bio-Filter & Solar Buyback',
    shortLabel: 'Bio-Filter ZLD',
    cost: 48,
    upgradeCost: 58,
    x: 848,
    y: 326,
    rechargePerSec: 1.5,
    litersPerLevel: 240000,
    color: '#a78bfa',
    tagline: 'Vetiver reeds purify effluent + solar net-metering pays farmers to stop pumping!',
    scienceNote: 'Root-zone phytoremediation paired with PM-KUSUM solar feed-in cuts pollution plumes and excess pumping.'
  }
];

export const STORY_WAVES = [
  {
    wave: 1,
    title: 'Wave 1: Parched Silence',
    subtitle: 'Tap glowing red leaks & build your first Check Dam or Baoli.',
    durationSec: 36,
    drainPerSec: 1.45,
    anomalyRateSec: 3.8,
    stormMode: 'DRY',
    targetHealth: 52,
    villagerOpening: '"Our shallow wells fell silent... catch the clouds and build a Check Dam!"'
  },
  {
    wave: 2,
    title: 'Wave 2: First Monsoon Whisper',
    subtitle: 'Catch drifting clouds & trap rushing storm runoff before it escapes!',
    durationSec: 38,
    drainPerSec: 1.85,
    anomalyRateSec: 3.1,
    stormMode: 'MONSOON',
    targetHealth: 66,
    villagerOpening: '"Thunder on the ridge! Channel the rain before concrete carries it away!"'
  },
  {
    wave: 3,
    title: 'Wave 3: Crossroads of the Harvest',
    subtitle: 'Upgrade Harit Terraces to Drip & Millets while sealing borewell waste.',
    durationSec: 40,
    drainPerSec: 2.35,
    anomalyRateSec: 2.6,
    stormMode: 'GOLDEN_HOUR',
    targetHealth: 78,
    villagerOpening: '"Farmers are switching off flood pipes—watch the green shoot through dry loam!"'
  },
  {
    wave: 4,
    title: 'Wave 4: Shadow on Udyog Creek',
    subtitle: 'Deploy Bio-Filter reeds & intercept purple industrial leachate plumes!',
    durationSec: 42,
    drainPerSec: 2.8,
    anomalyRateSec: 2.2,
    stormMode: 'TWILIGHT',
    targetHealth: 88,
    villagerOpening: '"Untreated factory runoff threatens the town pump—plant Bio-Filter reeds fast!"'
  },
  {
    wave: 5,
    title: 'Wave 5: The Eternal Oasis Awakening',
    subtitle: 'Unleash VARSHA BLESSING (Spacebar) & reach 100% Aquifer Sanctuary Resonance!',
    durationSec: 45,
    drainPerSec: 3.1,
    anomalyRateSec: 1.9,
    stormMode: 'STARLIGHT',
    targetHealth: 100,
    villagerOpening: '"One final climate test! Unite sky rain, ancient stepwells, and living soil!"'
  }
];

export const VILLAGER_STORIES = {
  LEAK_FIXED: [
    'Meera sealed her kitchen tap drip (+10,950 L/yr saved)!',
    'School caretaker repaired 3 hostel valves!',
    'Borewell timer locked before midnight overflow!',
    'Community cistern cover stopped summer evaporation!'
  ],
  RUNOFF_SAVED: [
    'Check-dam boulders caught a hillside torrent!',
    'Flash storm soaked straight into dry basalt fissures!',
    'Temple percolation bund overflowed gently into the well!'
  ],
  PLUME_CLEANED: [
    'Vetiver roots absorbed 88% of creek nitrates!',
    'Activated charcoal bed restored crystal well water!',
    'Industrial loop switched to Zero Liquid Discharge!'
  ],
  UPGRADED: [
    'Herons returned to roost beside the brimming Baoli!',
    'Fireflies shimmer above newly watered millet fields!',
    'Three village handpumps surged clean sweet water today!'
  ]
};
