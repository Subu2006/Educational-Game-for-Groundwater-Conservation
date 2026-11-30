// server/routes/api/v1/scenarios.routes.js
const express = require('express');
const router = express.Router();
const { ScenarioController } = require('../../../controllers/scenarioController');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');
const { createCustomScenarioValidator, updateCustomScenarioValidator } = require('../../../validators');

router.get('/prebuilt', optionalAuth, ScenarioController.getPrebuilt);
router.get('/prebuilt/:id', optionalAuth, ScenarioController.getPrebuiltById);
router.get('/cgwb-data', optionalAuth, ScenarioController.getCgwbReferenceData);
router.get('/custom', optionalAuth, ScenarioController.getCustom);
router.post('/custom', authenticateJWT, createCustomScenarioValidator, ScenarioController.createCustom);
router.put('/custom/:id', authenticateJWT, updateCustomScenarioValidator, ScenarioController.updateCustom);
router.delete('/custom/:id', authenticateJWT, ScenarioController.deleteCustom);

module.exports = router;
