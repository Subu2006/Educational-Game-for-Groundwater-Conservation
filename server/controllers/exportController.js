// server/controllers/exportController.js
// Unit I: File-system, Streams, and Zlib Compression Controller
const ExportService = require('../services/exportService');

class ExportController {
  /**
   * Downloads compressed Gzip JSON report
   * GET /api/v1/export/sessions/:sessionId/gzip
   */
  static async exportGzipReport(req, res, next) {
    try {
      const { sessionId } = req.params;
      await ExportService.streamGzipTelemetryReport(sessionId, res);
    } catch (err) {
      next(err);
    }
  }

  /**
   * Downloads streamed CSV telemetry data
   * GET /api/v1/export/sessions/:sessionId/csv
   */
  static async exportCsvReport(req, res, next) {
    try {
      const { sessionId } = req.params;
      await ExportService.streamCsvTelemetryReport(sessionId, res);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ExportController;
