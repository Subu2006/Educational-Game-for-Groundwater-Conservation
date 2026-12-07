// server/routes/api/v1/index.js
// Unit II: Modular API Routers and API Versioning (/api/v1)
const express = require('express');
const router = express.Router();
const prisma = require('../../../config/prisma');
const { getMongoStatus } = require('../../../config/mongo');
const { detectProviderFromUrl, detectPrismaProviderInSchema } = require('../../../scripts/syncPrismaProvider');

const authRoutes = require('./auth.routes');
const simulationRoutes = require('./simulation.routes');
const scenariosRoutes = require('./scenarios.routes');
const quizzesRoutes = require('./quizzes.routes');
const classroomsRoutes = require('./classrooms.routes');
const analyticsRoutes = require('./analytics.routes');
const aiAdvisorRoutes = require('./aiAdvisor.routes');
const telemetryRoutes = require('./telemetry.routes');
const exportRoutes = require('./export.routes');
const learningRoutes = require('./learning.routes');
const adminRoutes = require('./admin.routes');

router.use('/auth', authRoutes);
router.use('/simulation', simulationRoutes);
router.use('/scenarios', scenariosRoutes);
router.use('/quizzes', quizzesRoutes);
router.use('/classrooms', classroomsRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai-advisor', aiAdvisorRoutes);
router.use('/telemetry', telemetryRoutes);
router.use('/export', exportRoutes);
router.use('/learning', learningRoutes);
router.use('/admin', adminRoutes);

router.get('/health', async (req, res) => {
  let relationalStatus = 'CONNECTED';
  try {
    if (typeof prisma.$queryRaw === 'function') {
      await prisma.$queryRaw`SELECT 1`;
    }
  } catch (err) {
    relationalStatus = 'ERROR';
  }

  const relationalProvider =
    detectProviderFromUrl(process.env.DATABASE_URL) || detectPrismaProviderInSchema() || 'unknown';
  const mongo = getMongoStatus();
  const isHealthy = relationalStatus === 'CONNECTED';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ONLINE' : 'DEGRADED',
    version: '1.0.0',
    apiVersion: 'v1',
    service: 'AquaQuest / AquaFlow Groundwater Education API',
    databases: {
      relational: {
        status: relationalStatus,
        provider: relationalProvider
      },
      documentStore: {
        status: mongo.connected ? 'CONNECTED' : 'FALLBACK_FS',
        mode: mongo.mode,
        uriConfigured: mongo.uriConfigured
      }
    },
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
