// server/routes/api/v1/simulation.routes.js
const express = require('express');
const router = express.Router();
const SimulationController = require('../../../controllers/simulationController');
const { createSessionValidator, turnDecisionValidator } = require('../../../validators');
const { authenticateJWT } = require('../../../middleware/auth');

router.get('/policies', SimulationController.getPolicies);
router.post('/start', authenticateJWT, createSessionValidator, SimulationController.startSession);
router.post('/turn', authenticateJWT, turnDecisionValidator, SimulationController.executeTurn);
router.get('/user/history', authenticateJWT, SimulationController.getUserSessions);
router.get('/:id', authenticateJWT, SimulationController.getSession);

module.exports = router;
