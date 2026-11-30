// server/routes/api/v1/analytics.routes.js
const express = require('express');
const router = express.Router();
const AnalyticsController = require('../../../controllers/analyticsController');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');

router.get('/leaderboard', optionalAuth, AnalyticsController.getLeaderboard);
router.get('/dashboard', authenticateJWT, AnalyticsController.getStudentDashboard);
router.get('/xp-ledger', authenticateJWT, AnalyticsController.getXpLedger);
router.get('/teacher', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), AnalyticsController.getTeacherAnalytics);

module.exports = router;

