// server/routes/api/v1/telemetry.routes.js
// Unit IV: Mongoose Telemetry & Water Audit Routes
const express = require('express');
const router = express.Router();
const TelemetryController = require('../../../controllers/telemetryController');
const { authenticateJWT } = require('../../../middleware/auth');
const { createAuditValidator } = require('../../../validators');

router.get('/sessions/:sessionId', authenticateJWT, TelemetryController.getSessionTelemetry);
router.post('/audits', authenticateJWT, createAuditValidator, TelemetryController.createWaterAudit);
router.get('/audits/my', authenticateJWT, TelemetryController.getMyWaterAudits);

module.exports = router;

