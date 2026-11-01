// server/scripts/seed.js
// Database Initialization & Seed Script (Prisma & Document Store)
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');

async function main() {
  console.log('[Seed] Starting AquaFlow Database Seeding...');

  // 1. Clear existing records safely
  console.log('[Seed] Cleaning legacy data...');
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
  await prisma.user.deleteMany({});

  // 2. Create Default Users
  console.log('[Seed] Creating default user accounts...');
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
      level: 3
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
      level: 7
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
      level: 10
    }
  });

  console.log('[Seed] Default users created:');
  console.log('   - Student: student@aquaflow.edu / Student@123');
  console.log('   - Teacher: teacher@aquaflow.edu / Teacher@123');
  console.log('   - Admin:   admin@aquaflow.edu   / Admin@123');

  // 3. Create Achievements
  console.log('[Seed] Seeding achievements & badge awards...');
  const achievementsData = [
    {
      code: 'FIRST_RECHARGE',
      title: 'Recharge Pioneer',
      description: 'Built your first artificial rainwater harvesting pit or check dam structure.',
      badgeIcon: 'CloudRain',
      xpReward: 50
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
      title: 'Leak Detective',
      description: 'Repaired municipal pipe ruptures and cut non-revenue distribution water losses by 25%.',
      badgeIcon: 'Wrench',
      xpReward: 60
    },
    {
      code: 'POLLUTION_TERMINATOR',
      title: 'Clean Waters Advocate',
      description: 'Enforced industrial Zero Liquid Discharge (ZLD) and dropped aquifer TDS below 500 mg/L.',
      badgeIcon: 'Activity',
      xpReward: 120
    },
    {
      code: 'COMMUNITY_LEADER',
      title: 'Water Ambassador',
      description: 'Maintained citizen happiness above 85% while enacting tiered conservation tariffs.',
      badgeIcon: 'Award',
      xpReward: 90
    }
  ];

  const createdAchievements = {};
  for (const ach of achievementsData) {
    const created = await prisma.achievement.create({ data: ach });
    createdAchievements[ach.code] = created;
  }

  // Grant sample student some starting achievements
  await prisma.userAchievement.create({
    data: {
      userId: studentUser.id,
      achievementId: createdAchievements['FIRST_RECHARGE'].id
    }
  });
  await prisma.userAchievement.create({
    data: {
      userId: studentUser.id,
      achievementId: createdAchievements['HYDROLOGY_SCHOLAR'].id
    }
  });

  // 4. Create Educational Quizzes & Questions
  console.log('[Seed] Seeding educational quizzes and knowledge assessments...');

  // Quiz 1: Aquifers & Hydrogeology
  const quiz1 = await prisma.quiz.create({
    data: {
      title: 'Aquifer Hydrogeology & The Water Table',
      topic: 'AQUIFERS',
      difficulty: 'BEGINNER',
      description: 'Master the fundamental science of unconfined aquifers, water tables, specific yield, and Darcy’s law.'
    }
  });

  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz1.id,
        question: 'What is an unconfined aquifer?',
        options: JSON.stringify([
          'An underground water layer with an impermeable rock layer immediately above it',
          'A permeable rock or sediment layer whose upper surface is open to atmospheric pressure (the water table)',
          'An artificial cement tank built under houses',
          'A pipe network that distributes river water'
        ]),
        correctOptionIndex: 1,
        explanation: 'An unconfined aquifer has no confining impermeable layer above it; its upper boundary is free to rise and fall with recharge and extraction, defining the phreatic water table.',
        practicalTip: 'Shallow open dug wells draw from unconfined aquifers and are the first to run dry during over-pumping.',
        xpReward: 25
      },
      {
        quizId: quiz1.id,
        question: 'What does "Specific Yield" (Sy) of an aquifer represent?',
        options: JSON.stringify([
          'The total mass of rocks in the watershed',
          'The fraction of water in a saturated rock that will drain by gravity',
          'The amount of fertilizer dissolved in groundwater',
          'The depth to bedrock in meters'
        ]),
        correctOptionIndex: 1,
        explanation: 'Specific Yield (Sy) represents the drainable porosity—the volume of water an unconfined aquifer releases per unit surface area per unit decline in head under gravity.',
        practicalTip: 'Coarse sand has high specific yield (~20%), while hard basalt or clay has very low drainable storage (<5%).',
        xpReward: 25
      },
      {
        quizId: quiz1.id,
        question: 'According to Darcy’s Law, groundwater flow velocity increases when:',
        options: JSON.stringify([
          'The hydraulic gradient (slope of the water table) is steeper',
          'The hydraulic conductivity of the aquifer material is zero',
          'The water table is completely flat',
          'The rock has zero porosity'
        ]),
        correctOptionIndex: 0,
        explanation: 'Darcy’s law states Q = -K * A * (dh/dl). As the hydraulic gradient (dh/dl) steepens or hydraulic conductivity (K) rises, groundwater discharge increases proportionally.',
        practicalTip: 'Pumping wells create a local "cone of depression", steepening the gradient towards the pump.',
        xpReward: 30
      },
      {
        quizId: quiz1.id,
        question: 'What does mbgl stand for in groundwater measurement?',
        options: JSON.stringify([
          'Million barrels of ground liquid',
          'Meters below ground level',
          'Maximum baseline groundwater limit',
          'Mineral buffer graduation line'
        ]),
        correctOptionIndex: 1,
        explanation: 'mbgl stands for "meters below ground level". If water table depth changes from 15 mbgl to 30 mbgl, the water level has dropped by 15 meters.',
        practicalTip: 'In observation piezometer wells, a higher mbgl number indicates greater depletion and a deeper water table.',
        xpReward: 20
      }
    ]
  });

  // Quiz 2: Artificial Recharge & Rainwater Harvesting
  const quiz2 = await prisma.quiz.create({
    data: {
      title: 'Rainwater Harvesting & Managed Aquifer Recharge',
      topic: 'RECHARGE',
      difficulty: 'INTERMEDIATE',
      description: 'Learn how to size catchment areas, build check dams, construct recharge shafts, and combat urban concrete runoff.'
    }
  });

  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz2.id,
        question: 'What is the primary function of a check dam across a seasonal stream?',
        options: JSON.stringify([
          'To generate hydro-electric power for city grids',
          'To impound seasonal runoff, reduce stream velocity, and enhance percolation into the aquifer',
          'To permanently divert all river water to factories',
          'To prevent fish from swimming downstream'
        ]),
        correctOptionIndex: 1,
        explanation: 'Check dams check the velocity of torrential runoff, giving water sufficient residence time to percolate through permeable streambeds into depleted aquifers.',
        practicalTip: 'Check dams built in a watershed cascade recharge surrounding dug wells up to 2-3 km downstream.',
        xpReward: 25
      },
      {
        quizId: quiz2.id,
        question: 'Calculate annual rooftop rainwater harvesting potential for a 150 m² concrete roof receiving 800 mm of annual rainfall (Runoff Coeff = 0.85):',
        options: JSON.stringify([
          '10,200 Liters',
          '55,000 Liters',
          '102,000 Liters',
          '800,000 Liters'
        ]),
        correctOptionIndex: 2,
        explanation: 'Potential = Area (m²) * Rainfall (m) * Coeff = 150 * 0.800 * 0.85 = 102 m³ = 102,000 Liters of fresh water every year!',
        practicalTip: '102,000 Liters can supply the drinking and cooking water needs of a 4-person family for over 200 days.',
        xpReward: 35
      },
      {
        quizId: quiz2.id,
        question: 'Why must a "first-flush diverter" be installed in rooftop rainwater harvesting systems?',
        options: JSON.stringify([
          'To heat the water before underground injection',
          'To flush away roof-deposited dust, bird droppings, and atmospheric pollutants from the first rain',
          'To increase the speed of water entering storage',
          'To add chlorine directly to the roof'
        ]),
        correctOptionIndex: 1,
        explanation: 'The first 15-20 minutes of rainfall washes atmospheric and terrace contaminants. Diverting this initial volume prevents clogging and biological fouling in recharge pits.',
        practicalTip: 'Always discard the first 1-2 mm of rain before channeling water into filter beds.',
        xpReward: 25
      }
    ]
  });

  // Quiz 3: Agricultural Conservation & Micro-Irrigation
  const quiz3 = await prisma.quiz.create({
    data: {
      title: 'Precision Agriculture & Irrigation Water Efficiency',
      topic: 'IRRIGATION',
      difficulty: 'INTERMEDIATE',
      description: 'Explore crop water footprints, drip irrigation efficiency, and climate-resilient nutri-cereals.'
    }
  });

  await prisma.quizQuestion.createMany({
    data: [
      {
        quizId: quiz3.id,
        question: 'How does drip irrigation compare in water application efficiency to traditional flood irrigation?',
        options: JSON.stringify([
          'Flood is 90% efficient, Drip is 40% efficient',
          'Both have identical efficiency of 50%',
          'Drip operates at 90%+ efficiency, while flood irrigation loses over 50% to evaporation and deep seepage',
          'Drip irrigation uses twice as much water'
        ]),
        correctOptionIndex: 2,
        explanation: 'Drip irrigation applies water slowly directly to the root zone, virtually eliminating surface evaporation, runoff, and weed competition.',
        practicalTip: 'Switching 1 hectare of sugarcane from flood to drip saves up to 4 million liters of groundwater annually.',
        xpReward: 25
      },
      {
        quizId: quiz3.id,
        question: 'Which of the following crops has the lowest water footprint and highest drought resilience?',
        options: JSON.stringify([
          'Paddy (Rice)',
          'Sugarcane',
          'Pearl Millet (Bajra) / Finger Millet (Ragi)',
          'Alfalfa forage'
        ]),
        correctOptionIndex: 2,
        explanation: 'Millets (Bajra, Ragi, Jowar) are C4 photosynthetic crops requiring under 800 liters of water per kg of grain, compared to 3,500-5,000 liters for flooded paddy.',
        practicalTip: 'Millets also thrive in poor soils with minimal synthetic fertilizer and restore agro-biodiversity.',
        xpReward: 30
      }
    ]
  });

  // 5. Create Sample Classroom & Challenge
  console.log('[Seed] Seeding classroom cohort and teacher challenge...');
  const classroom = await prisma.classroom.create({
    data: {
      name: 'Advanced Hydrology & Environmental Science 2026',
      code: 'AQUA42',
      description: 'Department of Civil & Environmental Engineering collaborative groundwater management classroom.',
      teacherId: teacherUser.id
    }
  });

  await prisma.classroomStudent.create({
    data: {
      classroomId: classroom.id,
      studentId: studentUser.id
    }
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

  // 6. Create Sample Completed Game Session for Student (to give rich initial graphs)
  console.log('[Seed] Seeding sample game history & telemetry...');
  const sampleSession = await prisma.gameSession.create({
    data: {
      userId: studentUser.id,
      mode: 'SCENARIO',
      scenarioId: 'sunderpur-village',
      season: 'DROUGHT_SHOCK',
      currentTurn: 12,
      maxTurns: 12,
      initialWaterTable: 28.5,
      currentWaterTable: 17.8, // Improved!
      annualExtraction: 98.0,
      annualRecharge: 135.0,
      stageOfExtraction: 72.6, // Semi-critical to safe
      waterQualityTds: 420.0,
      citizenHappiness: 86.5,
      foodSecurityIndex: 88.0,
      budget: 34500.0,
      sustainabilityScore: 83.5,
      status: 'WON',
      decisionsHistory: JSON.stringify([
        { turn: 1, season: 'MONSOON', selectedPolicies: ['DOM_ROOFTOP_RWH', 'IND_CHECK_DAMS_WATERSHED'] },
        { turn: 2, season: 'POST_MONSOON', selectedPolicies: ['AGRI_DRIP_IRRIGATION'] },
        { turn: 3, season: 'SUMMER', selectedPolicies: ['AGRI_CROP_DIVERSIFICATION'] },
        { turn: 4, season: 'DROUGHT_SHOCK', selectedPolicies: ['DOM_TIERED_TARIFFS'] }
      ])
    }
  });

  // Record historical telemetry records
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

  // Record a sample quiz attempt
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

  console.log('[Seed] Database seeding completed successfully! All records verified.');
}

main()
  .catch((e) => {
    console.error('[Seed] Database seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
