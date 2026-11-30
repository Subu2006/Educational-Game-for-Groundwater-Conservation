// server/routes/api/v1/simulation.routes.js
const express = require('express');
const router = express.Router();
const SimulationController = require('../../../controllers/simulationController');
const {
  createSessionValidator,
  turnDecisionValidator,
  waterBalanceValidator,
  rwhCalculateValidator
} = require('../../../validators');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');

router.get('/policies', SimulationController.getPolicies);
router.post('/start', authenticateJWT, createSessionValidator, SimulationController.startSession);
router.get('/active', authenticateJWT, SimulationController.getActiveSession);
router.post('/turn', authenticateJWT, turnDecisionValidator, SimulationController.executeTurn);
router.post('/future-vision', optionalAuth, SimulationController.projectFutureVision);
router.post('/rwh-calculate', optionalAuth, rwhCalculateValidator, SimulationController.calculateRwhTank);
router.post('/water-balance', optionalAuth, waterBalanceValidator, SimulationController.runWaterBalanceModel);
router.get('/user/history', authenticateJWT, SimulationController.getUserSessions);
router.get('/:id', authenticateJWT, SimulationController.getSession);

module.exports = router;
