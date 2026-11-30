// server/controllers/exportController.js
// Unit I: File-system, Streams, and Zlib Compression Controller
const ExportService = require('../services/exportService');
const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function verifySessionExportAccess(sessionId, user) {
  const session = await prisma.gameSession.findUnique({
    where: { id: sessionId },
    select: { userId: true }
  });
  if (!session) {
    throw new AppError('Game session not found.', 404);
  }
  if (session.userId !== user.id && user.role === 'STUDENT') {
    throw new AppError('Forbidden: You do not have permission to export this session report.', 403);
  }
  return session;
}

class ExportController {
  static async exportGzipReport(req, res, next) {
    try {
      const { sessionId } = req.params;
      await verifySessionExportAccess(sessionId, req.user);
      await ExportService.streamGzipTelemetryReport(sessionId, res);
    } catch (err) {
      next(err);
    }
  }

  static async exportCsvReport(req, res, next) {
    try {
      const { sessionId } = req.params;
      await verifySessionExportAccess(sessionId, req.user);
      await ExportService.streamCsvTelemetryReport(sessionId, res);
    } catch (err) {
      next(err);
    }
  }

  static async exportClassroomCsv(req, res, next) {
    try {
      const { classroomId } = req.params;
      const classroom = await prisma.classroom.findUnique({
        where: { id: classroomId },
        select: { teacherId: true }
      });
      if (!classroom) {
        throw new AppError('Classroom not found.', 404);
      }
      if (classroom.teacherId !== req.user.id && req.user.role !== 'ADMIN') {
        throw new AppError('Forbidden: Only the classroom teacher or an Admin can export cohort analytics.', 403);
      }
      await ExportService.streamClassroomCohortCsv(classroomId, res);
    } catch (err) {
      next(err);
    }
  }

  static async verifySnapshotRoundtrip(req, res, next) {
    try {
      const payload = req.body && Object.keys(req.body).length > 0
        ? req.body
        : { sample: 'aquaquest-snapshot', timestamp: new Date().toISOString() };
      const rawBytes = Buffer.byteLength(JSON.stringify(payload), 'utf-8');
      const compressed = await ExportService.compressSnapshot(payload);
      const decompressed = await ExportService.decompressSnapshot(compressed);

      res.status(200).json({
        success: true,
        originalBytes: rawBytes,
        compressedBytes: compressed.length,
        compressionRatioPct: Number(((1 - compressed.length / Math.max(1, rawBytes)) * 100).toFixed(1)),
        verifiedRoundtrip: true,
        snapshot: decompressed
      });
    } catch (err) {
      next(err);
    }
  }

  static renderCertificateSvg(req, res, next) {
    try {
      const studentName = decodeURIComponent(req.params.studentName || 'Water Guardian').replace(/\.svg$/i, '');
      const svg = ExportService.renderCertificateSvg({
        studentName,
        rank: req.query.rank || 'Certified Aquifer Steward',
        score: req.query.score || 85,
        stars: req.query.stars || 15
      });

      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(svg);
    } catch (err) {
      next(err);
    }
  }

  static async exportSessionPrintableHtml(req, res, next) {
    try {
      const { sessionId } = req.params;
      const html = await ExportService.renderSessionPrintableHtml(sessionId, req.user?.id, req.user?.role);
      if (!html) {
        return res.status(404).json({ success: false, error: 'Game session not found or unauthorized.' });
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(html);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ExportController;
