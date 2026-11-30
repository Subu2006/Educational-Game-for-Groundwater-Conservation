// server/routes/api/v1/learning.routes.js
const express = require('express');
const router = express.Router();
const LearningController = require('../../../controllers/learningController');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');
const {
  createPledgeValidator,
  solveDetectiveValidator,
  verifyPledgeValidator,
  dropByDropValidator,
  sanctuaryRunValidator,
  assessmentValidator,
  unlockCardValidator,
  challengeIdValidator
} = require('../../../validators');

// Pre/Post Learning Impact Assessments
router.get('/assessment/questions', optionalAuth, LearningController.getImpactQuestions);
router.post('/assessment', authenticateJWT, assessmentValidator, LearningController.submitImpactAssessment);

// Hydro-Journal Knowledge Cards & Discoveries
router.get('/knowledge-cards', optionalAuth, LearningController.getKnowledgeCards);
router.post('/knowledge-cards/unlock', authenticateJWT, unlockCardValidator, LearningController.unlockKnowledgeCard);

// Groundwater Detective Lab
router.get('/detective-cases', optionalAuth, LearningController.getDetectiveCases);
router.post('/detective-cases/solve', optionalAuth, solveDetectiveValidator, LearningController.solveDetectiveCase);

// Real-World Conservation Pledges & Teacher Verification
router.get('/pledges', optionalAuth, LearningController.listPublicAndMyPledges);
router.post('/pledges', authenticateJWT, createPledgeValidator, LearningController.createPledge);
router.patch('/pledges/:id/verify', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), verifyPledgeValidator, LearningController.verifyPledge);

// Notifications
router.get('/notifications', authenticateJWT, LearningController.getNotifications);
router.patch('/notifications/read', authenticateJWT, LearningController.markNotificationsRead);

// Regional Climate Rainfall Lookup
router.get('/climate-rainfall', optionalAuth, LearningController.getRegionalRainfall);

// Drop by Drop Tactile Aquifer Game Progress
router.get('/drop-by-drop/progress', optionalAuth, LearningController.getDropByDropProgress);
router.post('/drop-by-drop/complete', authenticateJWT, dropByDropValidator, LearningController.recordDropByDropCompletion);

// PRANA: Living Oasis (Aqua Sanctum) Leaderboard & Telemetry
router.get('/sanctuary/leaderboard', optionalAuth, LearningController.getSanctuaryLeaderboard);
router.post('/sanctuary/complete', authenticateJWT, sanctuaryRunValidator, LearningController.recordSanctuaryRun);

// Daily & Weekly Verified Conservation Challenges
router.get('/challenges', optionalAuth, LearningController.getChallenges);
router.post('/challenges/:id/join', authenticateJWT, challengeIdValidator, LearningController.joinChallenge);
router.post('/challenges/:id/verify', authenticateJWT, challengeIdValidator, LearningController.verifyAndCompleteChallenge);

module.exports = router;
