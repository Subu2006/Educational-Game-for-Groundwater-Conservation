// server/routes/api/v1/scenarios.routes.js
const express = require('express');
const router = express.Router();
const { ScenarioController } = require('../../../controllers/scenarioController');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');

router.get('/prebuilt', optionalAuth, ScenarioController.getPrebuilt);
router.get('/prebuilt/:id', optionalAuth, ScenarioController.getPrebuiltById);
router.get('/custom', optionalAuth, ScenarioController.getCustom);
router.post('/custom', authenticateJWT, ScenarioController.createCustom);

module.exports = router;
