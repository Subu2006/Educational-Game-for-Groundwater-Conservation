// server/services/exportService.js
// Unit I: Node.js Core Modules, Streams, JSON Processing, and Zlib Compression
const zlib = require('zlib');
const { Readable, Transform, pipeline } = require('stream');
const prisma = require('../config/prisma');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');

class ExportService {
  /**
   * Streams game telemetry audit logs compressed with Gzip
   * Showcases zlib.createGzip() and Stream Pipelines (AWD Unit I)
   */
  static async streamGzipTelemetryReport(sessionId, res) {
    // 1. Fetch telemetry records
    const telemetry = await TelemetryRepository.findBySession(sessionId, { page: 1, limit: 1000 });
    const sessionMeta = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: { user: { select: { username: true, fullName: true, email: true } } }
    });

    const reportPayload = {
      reportType: 'GROUNDWATER_AQUIFER_AUDIT_REPORT',
      generatedAt: new Date().toISOString(),
      institution: 'AquaFlow Hydrological Educational Platform',
      sessionMetadata: sessionMeta,
      telemetryRecordsCount: telemetry.total,
      telemetryData: telemetry.items
    };

    const jsonString = JSON.stringify(reportPayload, null, 2);

    // 2. Set response headers for compressed stream download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Disposition', `attachment; filename="aquaflow-audit-${sessionId}.json.gz"`);

    // 3. Create readable stream from string, pipe through zlib gzip into HTTP response stream
    const readable = Readable.from([jsonString]);
    const gzip = zlib.createGzip({ level: 9 }); // Maximum compression

    pipeline(readable, gzip, res, (err) => {
      if (err) {
        console.error('[ExportService] Gzip pipeline streaming error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to compress and stream report' });
        }
      }
    });
  }

  /**
   * Streams telemetry records as formatted CSV using Node.js Transform streams
   */
  static async streamCsvTelemetryReport(sessionId, res) {
    const telemetry = await TelemetryRepository.findBySession(sessionId, { page: 1, limit: 1000 });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="aquaflow-telemetry-${sessionId}.csv"`);

    // Header row
    const csvHeader = 'Turn,Depth_mbgl,Darcy_Gradient,Soil_Moisture_Pct,TDS_mgL,Fluoride_mgL,Agri_Extraction_MCM,Dom_Extraction_MCM,Ind_Extraction_MCM,Stress_Category\n';
    res.write(csvHeader);

    // Transform stream converting objects to CSV rows
    const transformStream = new Transform({
      objectMode: true,
      transform(record, encoding, callback) {
        const row = [
          record.turn,
          record.piezometerReadingMbgl,
          record.darcyHydraulicGradient,
          record.soilMoisturePercentage,
          record.electricalConductivityUsCm,
          record.fluorideConcentrationMgL,
          record.extractionBreakdown?.agriculture || 0,
          record.extractionBreakdown?.domestic || 0,
          record.extractionBreakdown?.industrial || 0,
          record.stressCategory || 'SAFE'
        ].join(',') + '\n';
        callback(null, row);
      }
    });

    const readable = Readable.from(telemetry.items);

    pipeline(readable, transformStream, res, (err) => {
      if (err) {
        console.error('[ExportService] CSV stream error:', err);
      }
    });
  }
}

module.exports = ExportService;
