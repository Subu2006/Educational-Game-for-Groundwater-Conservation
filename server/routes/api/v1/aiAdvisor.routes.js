// server/routes/api/v1/aiAdvisor.routes.js
const express = require('express');
const router = express.Router();
const AIAdvisorController = require('../../../controllers/aiAdvisorController');
const { optionalAuth, authenticateJWT } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');
const { generateQuizValidator } = require('../../../validators');

router.get('/status', optionalAuth, AIAdvisorController.getStatus);
router.post('/ask', optionalAuth, AIAdvisorController.ask);
router.post('/hint', optionalAuth, AIAdvisorController.getHint);
router.post('/explain', optionalAuth, AIAdvisorController.explainRun);
router.post('/generate-quiz', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), generateQuizValidator, AIAdvisorController.generateQuizDraft);

module.exports = router;
