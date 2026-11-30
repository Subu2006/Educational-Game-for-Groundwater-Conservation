// server/routes/api/v1/export.routes.js
// Unit I: File-system, Streams, and Zlib Compression Routes
const express = require('express');
const router = express.Router();
const ExportController = require('../../../controllers/exportController');
const { authenticateJWT, optionalAuth } = require('../../../middleware/auth');
const { requireRole } = require('../../../middleware/rbac');

router.get('/sessions/:sessionId/gzip', authenticateJWT, ExportController.exportGzipReport);
router.get('/sessions/:sessionId/csv', authenticateJWT, ExportController.exportCsvReport);
router.get('/sessions/:sessionId/report.html', authenticateJWT, ExportController.exportSessionPrintableHtml);
router.get('/classrooms/:classroomId/csv', authenticateJWT, requireRole(['TEACHER', 'ADMIN']), ExportController.exportClassroomCsv);
router.post('/replay/compress-check', optionalAuth, ExportController.verifySnapshotRoundtrip);
router.get('/certificates/:studentName.svg', optionalAuth, ExportController.renderCertificateSvg);
router.get('/certificates/:studentName', optionalAuth, ExportController.renderCertificateSvg);

module.exports = router;
