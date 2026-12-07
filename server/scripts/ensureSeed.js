// server/scripts/ensureSeed.js
// Non-destructive startup helper for cloud deployment (Render, Railway, Docker):
// Only invokes seed.js when the relational User table is empty, while ensuring
// MongoDB KnowledgeCards and starter AquiferTelemetry exist whenever MongoDB is connected.
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const path = require('path');
const { execFileSync } = require('child_process');
const mongoose = require('mongoose');
const prisma = require('../config/prisma');
const { connectMongoDB, isMongoConnected } = require('../config/mongo');
const { KnowledgeCardRepository } = require('../models/mongoose/KnowledgeCard');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');

async function ensureMongoCollectionsPopulated() {
  await connectMongoDB();
  await KnowledgeCardRepository.listAll();

  if (isMongoConnected()) {
    const telemetryCount = await mongoose.connection
      .collection('aquifertelemetries')
      .countDocuments();
    if (telemetryCount === 0) {
      const sampleSession = await prisma.gameSession.findFirst({
        where: { scenarioId: 'sunderpur-village', status: 'WON' },
        select: { id: true, userId: true }
      });
      if (sampleSession) {
        const telemetryPoints = [
          { turn: 1, depth: 28.5, tds: 520, agri: 85, rch: 95 },
          { turn: 4, depth: 25.2, tds: 490, agri: 78, rch: 110 },
          { turn: 8, depth: 21.0, tds: 450, agri: 65, rch: 125 },
          { turn: 12, depth: 17.8, tds: 420, agri: 58, rch: 135 }
        ];
        for (const pt of telemetryPoints) {
          await TelemetryRepository.create({
            sessionId: sampleSession.id,
            userId: sampleSession.userId,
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
        console.log('[Deploy Boot] Backfilled starter AquiferTelemetry documents in MongoDB.');
      }
    }
  }
}

async function ensureSeed() {
  try {
    const userCount = await prisma.user.count();

    if (userCount > 0) {
      await ensureMongoCollectionsPopulated();
      await prisma.$disconnect();
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      console.log(`[Deploy Boot] Database already initialized (${userCount} user records present). Skipping full seed.`);
      return;
    }

    await prisma.$disconnect();
    console.log('[Deploy Boot] Empty database detected. Running initial seed script...');
    execFileSync(process.execPath, [path.join(__dirname, 'seed.js')], {
      stdio: 'inherit',
      env: process.env
    });
  } catch (err) {
    console.error('[Deploy Boot] Warning during ensureSeed:', err.message);
    await prisma.$disconnect().catch(() => {});
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
  }
}

ensureSeed();
