// server/scripts/seed.js
// Database Initialization & Seed Script (Prisma & Document Store)
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const prisma = require('../config/prisma');
const { connectMongoDB } = require('../config/mongo');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');
const { KnowledgeCardRepository } = require('../models/mongoose/KnowledgeCard');
const { SimulationEngine } = require('../services/simulationEngine');

async function main() {
  console.log('[Seed] Starting AquaQuest / AquaFlow Database Seeding...');
  await connectMongoDB();
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.collection('aquifertelemetries').deleteMany({}).catch(() => {});
  }

  // 1. Clear existing records safely in FK order
  await prisma.challengeParticipation.deleteMany({});
  await prisma.challenge.deleteMany({});
  await prisma.xPTransaction.deleteMany({});
  await prisma.refreshToken.deleteMany({});
  await prisma.sanctuaryRun.deleteMany({});
  await prisma.dropByDropProgress.deleteMany({});
  await prisma.simulationTurn.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.detectiveAttempt.deleteMany({});
  await prisma.knowledgeDiscovery.deleteMany({});
  await prisma.conservationPledge.deleteMany({});
  await prisma.learningAssessment.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.userAchievement.deleteMany({});
  await prisma.achievement.deleteMany({});
  await prisma.quizAttempt.deleteMany({});
  await prisma.quizQuestion.deleteMany({});
  await prisma.quiz.deleteMany({});
  await prisma.classroomChallenge.deleteMany({});
  await prisma.classroomStudent.deleteMany({});
  await prisma.classroom.deleteMany({});
  await prisma.gameSession.deleteMany({});
  await prisma.userProfile.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Create Default Users (with 1:1 UserProfile relational records)
  const salt = await bcrypt.genSalt(10);
  const studentPassword = await bcrypt.hash('Student@123', salt);
  const teacherPassword = await bcrypt.hash('Teacher@123', salt);
  const adminPassword = await bcrypt.hash('Admin@123', salt);

  const studentUser = await prisma.user.create({
    data: {
      email: 'student@aquaflow.edu',
      username: 'aarav_sharma',
      password: studentPassword,
      fullName: 'Aarav Sharma',
      role: 'STUDENT',
      avatar: 'droplet-blue',
      waterConservationScore: 84,
      totalXp: 350,
      level: 3,
      guardianCoins: 240,
      profile: {
        create: {
          preferredBasin: 'Sunderpur Alluvial Basin',
          district: 'Pune',
          dailyGoalLiters: 110,
          soundEnabled: true,
          bio: 'Undergraduate Civil & Water Resource Steward.'
        }
      }
    }
  });

  const teacherUser = await prisma.user.create({
    data: {
      email: 'teacher@aquaflow.edu',
      username: 'prof_ananya',
      password: teacherPassword,
      fullName: 'Prof. Ananya Iyer',
      role: 'TEACHER',
      avatar: 'leaf-green',
      waterConservationScore: 98,
      totalXp: 1200,
      level: 7,
      guardianCoins: 500,
      profile: {
        create: {
          preferredBasin: 'Deccan Plateau Fracture Belt',
          district: 'Chennai',
          dailyGoalLiters: 95,
          soundEnabled: true,
          bio: 'Faculty Coordinator for Watershed & Groundwater Sustainability.'
        }
      }
    }
  });

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@aquaflow.edu',
      username: 'dr_ramesh',
      password: adminPassword,
      fullName: 'Dr. Ramesh Chandra',
      role: 'ADMIN',
      avatar: 'shield-gold',
      waterConservationScore: 99,
      totalXp: 2500,
      level: 10,
      guardianCoins: 999,
      profile: {
        create: {
          preferredBasin: 'National CGWB Basin Governance',
          district: 'Delhi',
          dailyGoalLiters: 100,
          soundEnabled: true,
          bio: 'Platform Administrator & Database Architect.'
        }
      }
    }
  });

  // 3. Create Achievements
  const achievementsData = [
    {
      code: 'FIRST_DROP',
      title: 'First Drop Guardian',
      description: 'Completed your introductory aquifer exploration mission in Surya Nagar.',
      badgeIcon: 'Droplets',
      xpReward: 50
    },
    {
      code: 'FIRST_RECHARGE',
      title: 'Recharge Pioneer',
      description: 'Built your first artificial rainwater harvesting pit or check dam structure.',
      badgeIcon: 'CloudRain',
      xpReward: 60
    },
    {
      code: 'AGRI_REVOLUTION',
      title: 'Agritech Conservationist',
      description: 'Modernized farm fields with drip irrigation and climate-hardy millet crops.',
      badgeIcon: 'Sprout',
      xpReward: 75
    },
    {
      code: 'WATERSHED_GUARDIAN',
      title: 'Watershed Guardian',
      description: 'Guided an over-exploited watershed to certified Safe Aquifer status (SOE < 70%).',
      badgeIcon: 'ShieldCheck',
      xpReward: 150
    },
    {
      code: 'HYDROLOGY_SCHOLAR',
      title: 'Hydrology Scholar',
      description: 'Achieved a perfect 100% score on a challenging groundwater science quiz.',
      badgeIcon: 'GraduationCap',
      xpReward: 80
    },
    {
      code: 'DROUGHT_SURVIVOR',
      title: 'Drought Survivor',
      description: 'Sustained community water security through consecutive deficit monsoon seasons.',
      badgeIcon: 'SunMedium',
      xpReward: 100
    },
    {
      code: 'LEAK_DETECTIVE',
      title: 'Sponge City Architect',
      description: 'Repaired municipal pipe ruptures and retrofitted urban stormwater harvesting.',
      badgeIcon: 'Wrench',
      xpReward: 70
    },
    {
      code: 'POLLUTION_TERMINATOR',
      title: 'Clean Waters Advocate',
      description: 'Enforced industrial Zero Liquid Discharge (ZLD) and dropped aquifer TDS below 500 mg/L.',
      badgeIcon: 'Activity',
      xpReward: 120
    },
    {
      code: 'COASTAL_DEFENDER',
      title: 'Coastal Barrier Defender',
      description: 'Halted saline seawater intrusion using Ghyben-Herzberg hydraulic recharge barriers.',
      badgeIcon: 'Waves',
      xpReward: 110
    },
    {
      code: 'PLUME_HUNTER',
      title: 'Groundwater Detective',
      description: 'Triangulated a subsurface contamination plume in the Water Quality Lab.',
      badgeIcon: 'Search',
      xpReward: 85
    },
    {
      code: 'ZERO_RUNOFF_MASTER',
      title: 'Zero Runoff Master',
      description: 'Carved recharge channels and purified toxic plumes across Drop by Drop levels.',
      badgeIcon: 'Droplets',
      xpReward: 100
    },
    {
      code: 'SANCTUARY_ARCHITECT',
      title: 'Living Oasis Architect',
      description: 'Awakened the valley aquifer to 100% Sanctuary Resonance in PRANA: Living Oasis.',
      badgeIcon: 'Sparkles',
      xpReward: 175
    }
  ];

  const createdAchievements = {};
  for (const ach of achievementsData) {
    const created = await prisma.achievement.create({ data: ach });
    createdAchievements[ach.code] = created;
  }

  await prisma.userAchievement.createMany({
    data: [
      { userId: studentUser.id, achievementId: createdAchievements.FIRST_RECHARGE.id },
      { userId: studentUser.id, achievementId: createdAchievements.HYDROLOGY_SCHOLAR.id }
    ]
  });

  // 4. Create 5 Comprehensive Quizzes Covering All Pillars
  const quiz1 = await prisma.quiz.create({
    data: {
      title: 'Aquifer Hydrogeology & The Water Table',
      topic: 'AQUIFERS',
      difficulty: 'BEGINNER',
      description: 'Master unconfined aquifers, specific yield, hydraulic gradient, and Darcy’s Law.'
    }
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz1.id,
        question: 'What is an unconfined aquifer?',
        options: JSON.stringify([
          'An underground water layer trapped beneath impermeable clay',
          'A permeable rock or sediment layer whose upper water table is open to atmospheric pressure',
          'An artificial concrete basement tank',
          'A canal pipe network'
        ]),
        correctOptionIndex: 1,
        explanation: 'An unconfined aquifer has no confining aquitard above it; its phreatic water table rises and falls with recharge and pumping.',
        practicalTip: 'Shallow dug wells draw from unconfined aquifers and are first to dry up during overdraft.',
        xpReward: 25
      },
      {
        quizId: quiz1.id,
        question: 'What does "Specific Yield" (Sy) represent?',
        options: JSON.stringify([
          'Total rock weight in a basin',
          'The fraction of saturated water volume that drains naturally by gravity',
          'Dissolved mineral concentration in mg/L',
          'Depth to bedrock'
        ]),
        correctOptionIndex: 1,
        explanation: 'Specific Yield (Sy) is drainable porosity: coarse sand yields ~20%, whereas hard basalt yields <5%.',
        practicalTip: 'Low Sy means a small over-extraction causes a rapid drop in water table depth!',
        xpReward: 25
      },
      {
        quizId: quiz1.id,
        question: 'According to Darcy’s Law (Q = -K * A * dh/dl), flow increases when:',
        options: JSON.stringify([
          'The hydraulic gradient (dh/dl) is steeper or conductivity (K) is higher',
          'Hydraulic conductivity is zero',
          'The water table is completely flat',
          'Soil pores are sealed with concrete'
        ]),
        correctOptionIndex: 0,
        explanation: 'Discharge Q is proportional to hydraulic conductivity K and hydraulic gradient dh/dl.',
        practicalTip: 'Heavy pumping creates a steep Cone of Depression around borewells.',
        xpReward: 30
      },
      {
        quizId: quiz1.id,
        question: 'If a piezometer reading moves from 15 mbgl to 30 mbgl, what happened?',
        options: JSON.stringify([
          'The water table rose by 15 meters',
          'The water table dropped 15 meters deeper below ground level',
          'Water quality doubled',
          'Rainfall increased'
        ]),
        correctOptionIndex: 1,
        explanation: 'mbgl means "meters below ground level" — larger numbers mean deeper, more depleted water.',
        practicalTip: 'Tracking pre-monsoon vs post-monsoon mbgl reveals long-term aquifer trends.',
        xpReward: 20
      }
    ]
  });

  const quiz2 = await prisma.quiz.create({
    data: {
      title: 'Rainwater Harvesting & Artificial Recharge Engineering',
      topic: 'RECHARGE',
      difficulty: 'INTERMEDIATE',
      description: 'Design rooftop RWH catchments, first-flush diverters, check dams, and clay-piercing shafts.'
    }
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz2.id,
        question: 'What is the primary purpose of a cascade of check dams across a seasonal ravine?',
        options: JSON.stringify([
          'Generate hydro-electric power',
          'Slow torrential runoff so water has time to percolate into the shallow aquifer',
          'Divert rivers permanently out of the district',
          'Block groundwater movement'
        ]),
        correctOptionIndex: 1,
        explanation: 'Check dams reduce runoff velocity and increase wetted recharge duration.',
        practicalTip: 'Check dams revive dried dug wells 2–3 km downstream.',
        xpReward: 25
      },
      {
        quizId: quiz2.id,
        question: 'Calculate harvestable rain from a 150 m² concrete roof (Coeff 0.85) with 800 mm annual rain:',
        options: JSON.stringify(['10,200 Liters', '55,000 Liters', '102,000 Liters', '800,000 Liters']),
        correctOptionIndex: 2,
        explanation: '150 m² × 0.80 m × 0.85 = 102 m³ = 102,000 Liters per year.',
        practicalTip: 'Enough to meet drinking and cooking needs for a family of four for over half a year.',
        xpReward: 35
      },
      {
        quizId: quiz2.id,
        question: 'Why is a First-Flush Diverter mandatory in rooftop RWH?',
        options: JSON.stringify([
          'To warm rainwater',
          'To discard dusty, bird-dropping-laden initial runoff before entering filter beds',
          'To increase roof pressure',
          'To chlorinate groundwater'
        ]),
        correctOptionIndex: 1,
        explanation: 'Diverting the first 1–2 mm of rain prevents filter clogging and microbial contamination.',
        practicalTip: 'Pair first-flush valves with sand-gravel-charcoal filter chambers.',
        xpReward: 25
      }
    ]
  });

  const quiz3 = await prisma.quiz.create({
    data: {
      title: 'Precision Agriculture & Crop Water Footprints',
      topic: 'IRRIGATION',
      difficulty: 'INTERMEDIATE',
      description: 'Compare flood vs drip efficiency, millet water footprints, and smart solar pump tariffs.'
    }
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz3.id,
        question: 'How does precision drip irrigation compare to flood furrow irrigation?',
        options: JSON.stringify([
          'Flood is 90% efficient, drip is 40%',
          'Drip achieves ~90-95% root-zone efficiency while flood loses >50% to evaporation',
          'Both use equal groundwater',
          'Drip causes higher salinity'
        ]),
        correctOptionIndex: 1,
        explanation: 'Drip emitters deliver water slowly at plant roots, minimizing evaporation and weed uptake.',
        practicalTip: 'Laser land levelling + organic mulching further cuts irrigation cycles by 20%.',
        xpReward: 25
      },
      {
        quizId: quiz3.id,
        question: 'Which crop delivers highest nutrition per drop with <800 L/kg water footprint?',
        options: JSON.stringify([
          'Flooded Paddy Rice',
          'Sugarcane',
          'Finger Millet (Ragi) & Pearl Millet (Bajra)',
          'Water-intensive turf grass'
        ]),
        correctOptionIndex: 2,
        explanation: 'C4 millets thrive with <800 L/kg compared to 3,500-5,000 L/kg for flooded paddy.',
        practicalTip: 'Diversifying 35% of paddy acreage to millets/pulses drastically cuts regional SOE.',
        xpReward: 30
      },
      {
        quizId: quiz3.id,
        question: 'How can grid-connected solar pumps actually REDUCE groundwater over-pumping?',
        options: JSON.stringify([
          'Solar panels block rain',
          'Feed-in buyback tariffs pay farmers for selling surplus electricity instead of pumping 24/7',
          'Solar pumps run only at night',
          'They pump deeper automatically'
        ]),
        correctOptionIndex: 1,
        explanation: 'Smart net-metering gives surplus solar power an opportunity cost, rewarding water conservation.',
        practicalTip: 'See India’s PM-KUSUM grid-connected solar feeder model.',
        xpReward: 30
      }
    ]
  });

  const quiz4 = await prisma.quiz.create({
    data: {
      title: 'Groundwater Quality, Geogenic Toxins & Pollution Control',
      topic: 'POLLUTION',
      difficulty: 'ADVANCED',
      description: 'Diagnose fluoride leaching, nitrate plumes, industrial ZLD, and safe recharge rules.'
    }
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz4.id,
        question: 'Why does pumping past 30 mbgl in hard granite often cause high Fluoride (>1.5 mg/L)?',
        options: JSON.stringify([
          'Rainwater adds fluoride',
          'Deep fracture water has prolonged rock-water contact dissolving fluorite & apatite minerals',
          'Plastic pipes release fluoride',
          'Drip emitters add fluoride'
        ]),
        correctOptionIndex: 1,
        explanation: 'Over-exploitation forces extraction from deep mineral-rich crystalline fractures.',
        practicalTip: 'Shallow aquifer dilution via check dams lowers geogenic fluoride concentrations.',
        xpReward: 35
      },
      {
        quizId: quiz4.id,
        question: 'When should you NEVER inject surface runoff directly into a deep recharge shaft?',
        options: JSON.stringify([
          'During monsoon season',
          'When source water carries untreated industrial effluent, high TDS, or heavy sediment',
          'When water table is 25 mbgl',
          'After installing a sand-gravel filter'
        ]),
        correctOptionIndex: 1,
        explanation: 'Direct injection bypasses soil filtration; polluted runoff permanently contaminates deep aquifers.',
        practicalTip: 'CGWB requires source water treatment & silt traps before recharge.',
        xpReward: 35
      },
      {
        quizId: quiz4.id,
        question: 'Does boiling groundwater remove high Nitrate (NO3-) contamination?',
        options: JSON.stringify([
          'Yes, 100% evaporates',
          'No! Boiling evaporates pure water and CONCENTRATES dissolved nitrates further',
          'Only if boiled with salt',
          'Yes, it turns nitrate into oxygen'
        ]),
        correctOptionIndex: 1,
        explanation: 'Nitrates are non-volatile dissolved ions; boiling raises concentration, endangering infants.',
        practicalTip: 'Prevention via precision fertigation & lined soakage pits is vital.',
        xpReward: 30
      }
    ]
  });

  const quiz5 = await prisma.quiz.create({
    data: {
      title: 'Coastal Aquifers & CGWB Basin Governance',
      topic: 'GOVERNANCE',
      difficulty: 'ADVANCED',
      description: 'Master the Ghyben-Herzberg 1:40 coastal law and India’s CGWB extraction classifications.'
    }
  });
  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz5.id,
        question: 'According to the Ghyben-Herzberg principle, if coastal freshwater head drops by 1m:',
        options: JSON.stringify([
          'Seawater retreats 40m',
          'The denser saltwater interface rises ~40m upward/inland',
          'Nothing changes underground',
          'Rainfall increases by 40%'
        ]),
        correctOptionIndex: 1,
        explanation: 'Due to density difference (1.025 vs 1.000 g/cm³), z = 40 * h.',
        practicalTip: 'Coastal recharge barriers maintain positive head above sea level.',
        xpReward: 35
      },
      {
        quizId: quiz5.id,
        question: 'What Stage of Groundwater Extraction (SOE) classifies a block as CGWB "Over-Exploited"?',
        options: JSON.stringify(['Below 70%', '70% to 90%', '90% to 100%', 'Greater than 100%']),
        correctOptionIndex: 3,
        explanation: 'SOE > 100% means annual extraction exceeds annual extractable recharge (aquifer mining).',
        practicalTip: '730 of 6,762 Indian assessment blocks were categorized Over-Exploited in CGWB 2025.',
        xpReward: 25
      }
    ]
  });

  // 5. Classroom & Challenge
  const classroom = await prisma.classroom.create({
    data: {
      name: 'Advanced Hydrology & Environmental Science 2026',
      code: 'AQUA42',
      description: 'Department of Civil & Environmental Engineering collaborative groundwater management cohort.',
      teacherId: teacherUser.id
    }
  });

  await prisma.classroomStudent.create({
    data: { classroomId: classroom.id, studentId: studentUser.id }
  });

  await prisma.classroomChallenge.create({
    data: {
      classroomId: classroom.id,
      title: 'Restore Sunderpur Basin to Safe Aquifer Status',
      scenarioId: 'sunderpur-village',
      targetSustainabilityScore: 82,
      maxBudget: 60000,
      status: 'ACTIVE'
    }
  });

  // 6. Seed Sample Won Game Session + Learning Assessment + Pledge + Discoveries
  const initSim = SimulationEngine.initializeState({ mode: 'SCENARIO', scenarioId: 'sunderpur-village' });
  const sampleSession = await prisma.gameSession.create({
    data: {
      userId: studentUser.id,
      mode: 'SCENARIO',
      scenarioId: 'sunderpur-village',
      season: 'DROUGHT_SHOCK',
      currentTurn: 12,
      maxTurns: 12,
      initialWaterTable: 28.5,
      currentWaterTable: 17.8,
      annualExtraction: 98.0,
      annualRecharge: 135.0,
      stageOfExtraction: 72.6,
      waterQualityTds: 420.0,
      citizenHappiness: 86.5,
      foodSecurityIndex: 88.0,
      budget: 34500.0,
      sustainabilityScore: 83.5,
      status: 'WON',
      decisionsHistory: JSON.stringify([
        { turn: 1, season: 'MONSOON', selectedPolicies: ['DOM_ROOFTOP_RWH', 'IND_CHECK_DAMS_WATERSHED'] },
        { turn: 2, season: 'POST_MONSOON', selectedPolicies: ['AGRI_DRIP_IRRIGATION'] },
        { turn: 3, season: 'SUMMER', selectedPolicies: ['AGRI_CROP_DIVERSIFICATION'] }
      ]),
      aquiferStateJson: JSON.stringify(initSim)
    }
  });

  const telemetryPoints = [
    { turn: 1, depth: 28.5, tds: 520, agri: 85, rch: 95 },
    { turn: 4, depth: 25.2, tds: 490, agri: 78, rch: 110 },
    { turn: 8, depth: 21.0, tds: 450, agri: 65, rch: 125 },
    { turn: 12, depth: 17.8, tds: 420, agri: 58, rch: 135 }
  ];
  for (const pt of telemetryPoints) {
    await TelemetryRepository.create({
      sessionId: sampleSession.id,
      userId: studentUser.id,
      turn: pt.turn,
      piezometerReadingMbgl: pt.depth,
      darcyHydraulicGradient: 0.002,
      soilMoisturePercentage: 42.0,
      electricalConductivityUsCm: pt.tds * 1.5,
      fluorideConcentrationMgL: 0.7,
      nitrateConcentrationMgL: 14.0,
      extractionBreakdown: { agriculture: pt.agri, domestic: 18, industrial: 10 },
      rechargeBreakdown: { naturalInfiltration: pt.rch * 0.7, rainwaterHarvesting: pt.rch * 0.15, checkDams: pt.rch * 0.15 },
      notes: `Quarterly hydrological telemetry for Turn ${pt.turn}.`
    });
  }

  await prisma.quizAttempt.create({
    data: {
      userId: studentUser.id,
      quizId: quiz1.id,
      score: 4,
      totalQuestions: 4,
      passed: true,
      answers: JSON.stringify([1, 1, 0, 1])
    }
  });

  // Pre-assessment baseline for Learning Impact demonstration
  await prisma.learningAssessment.create({
    data: {
      userId: studentUser.id,
      phase: 'PRE',
      knowledgeScore: 52,
      applicationScore: 48,
      decisionScore: 55,
      awarenessScore: 60,
      overallScore: 53.8,
      answersJson: JSON.stringify([0, 1, 2, 1])
    }
  });

  // Sample real-world conservation pledge
  await prisma.conservationPledge.create({
    data: {
      userId: studentUser.id,
      title: 'Fixed 3 dripping hostel washroom taps & measured terrace RWH potential',
      category: 'LEAK_FIX',
      reflection: 'Audited our wing washrooms—3 leaking faucets lost ~90 L/day combined. Reported to facility warden and repaired washers within 24 hours.',
      estimatedLitersYear: 32850,
      status: 'SELF_REPORTED'
    }
  });

  // Unlock starter Knowledge Cards
  await prisma.knowledgeDiscovery.createMany({
    data: [
      { userId: studentUser.id, cardCode: 'CARD_AQUIFER_BASICS', sourceType: 'MISSION' },
      { userId: studentUser.id, cardCode: 'CARD_DRIP_MILLETS', sourceType: 'MISSION' }
    ]
  });

  await KnowledgeCardRepository.listAll();

  await prisma.notification.create({
    data: {
      userId: studentUser.id,
      title: 'Welcome to AquaQuest Living Aquifer',
      message: 'Joined classroom AQUA42. Complete your Sunderpur mission and log a real-world water audit to raise your Eco-Rank!',
      type: 'CLASSROOM'
    }
  });

  // Seed normalized SimulationTurn rows, DropByDropProgress & SanctuaryRun examples
  await prisma.simulationTurn.createMany({
    data: [
      {
        sessionId: sampleSession.id,
        turnNumber: 1,
        season: 'MONSOON',
        policiesEnacted: JSON.stringify(['DOM_ROOFTOP_RWH', 'IND_CHECK_DAMS_WATERSHED']),
        waterTableMbgl: 26.2,
        stageOfExtraction: 89.5,
        waterQualityTds: 485,
        sustainabilityScore: 71.0,
        budgetRemaining: 42500,
        narrative: 'Initial monsoon rainwater harvesting & check dams slowed surface runoff.'
      },
      {
        sessionId: sampleSession.id,
        turnNumber: 12,
        season: 'DROUGHT_SHOCK',
        policiesEnacted: JSON.stringify(['AGRI_DRIP_IRRIGATION', 'AGRI_CROP_DIVERSIFICATION']),
        waterTableMbgl: 17.8,
        stageOfExtraction: 72.6,
        waterQualityTds: 420,
        sustainabilityScore: 83.5,
        budgetRemaining: 34500,
        narrative: 'Sustained Safe Aquifer equilibrium achieved despite dry spell.'
      }
    ]
  });

  await prisma.dropByDropProgress.create({
    data: {
      userId: studentUser.id,
      levelNumber: 1,
      levelName: 'Surya Nagar',
      bestStars: 3,
      bestDropsSaved: 90,
      toxicPurified: 0,
      completionsCount: 1
    }
  });

  await prisma.sanctuaryRun.create({
    data: {
      userId: studentUser.id,
      mode: 'CAMPAIGN',
      score: 3650,
      wavesCleared: 5,
      aquiferHealth: 96,
      peakCombo: 5,
      litersEquivalent: 295000,
      sanctuaryAwakened: true
    }
  });

  // Seed Daily & Weekly Verified Conservation Challenges + Starter XP Ledger
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.challenge.createMany({
    data: [
      {
        code: 'CH_DRIP_STEWARD',
        title: 'Daily Drip & Efficiency Steward',
        description: 'Run any campaign/sandbox simulation turn using Precision Drip Irrigation or Crop Diversification.',
        challengeType: 'DAILY',
        xpReward: 120,
        criteriaJson: JSON.stringify({ requirePolicyAny: ['AGRI_DRIP_IRRIGATION', 'AGRI_CROP_DIVERSIFICATION'] }),
        endDate: nextWeek,
        isActive: true
      },
      {
        code: 'CH_WEEKLY_WATERSHED',
        title: 'Weekly Watershed Recharge Architect',
        description: 'Build artificial recharge structures (Rooftop RWH or Check Dams) in the 2.5D Simulator OR log a Campus RWH Audit.',
        challengeType: 'WEEKLY',
        xpReward: 220,
        criteriaJson: JSON.stringify({
          requirePolicyAny: ['DOM_ROOFTOP_RWH', 'IND_CHECK_DAMS_WATERSHED', 'IND_INJECTION_WELLS'],
          allowWaterAudit: true
        }),
        endDate: nextMonth,
        isActive: true
      },
      {
        code: 'CH_OASIS_AWAKENER',
        title: 'PRANA Sanctuary Awakening',
        description: 'Awaken Neer Valley to 100% Aquifer Resonance or clear Wave 3+ in PRANA: Living Oasis.',
        challengeType: 'WEEKLY',
        xpReward: 250,
        criteriaJson: JSON.stringify({ minSanctuaryWaves: 3 }),
        endDate: nextMonth,
        isActive: true
      },
      {
        code: 'CH_DEWDROP_COLLECTOR',
        title: 'Drop-by-Drop Carver Challenge',
        description: 'Complete at least 1 watershed level in Drop-by-Drop with Golden Dewdrop Stars.',
        challengeType: 'DAILY',
        xpReward: 110,
        criteriaJson: JSON.stringify({ minDropByDropLevels: 1 }),
        endDate: nextWeek,
        isActive: true
      }
    ]
  });

  await prisma.xPTransaction.createMany({
    data: [
      {
        userId: studentUser.id,
        amount: 105,
        reason: 'Passed Aquifer Hydrogeology & The Water Table Quiz (100%)',
        sourceType: 'QUIZ',
        sourceId: 'seed-quiz1'
      },
      {
        userId: studentUser.id,
        amount: 145,
        reason: 'Restored Sunderpur Basin Campaign & Sanctuary Oasis Milestone',
        sourceType: 'SANCTUARY',
        sourceId: 'seed-sanctuary-1'
      }
    ]
  });

  console.log('[Seed] Seeding completed! Users: student@aquaflow.edu, teacher@aquaflow.edu, admin@aquaflow.edu');
}

main()
  .catch((e) => {
    console.error('[Seed] Database seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
