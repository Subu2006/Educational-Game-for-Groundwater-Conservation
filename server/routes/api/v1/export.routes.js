// server/routes/api/v1/export.routes.js
// Unit I: File-system, Streams, and Zlib Compression Routes
const express = require('express');
const router = express.Router();
const ExportController = require('../../../controllers/exportController');
const { authenticateJWT } = require('../../../middleware/auth');

router.get('/sessions/:sessionId/gzip', authenticateJWT, ExportController.exportGzipReport);
router.get('/sessions/:sessionId/csv', authenticateJWT, ExportController.exportCsvReport);

module.exports = router;
