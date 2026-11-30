// server/services/exportService.js
// Unit I: Node.js Core Modules, Streams, JSON Processing, and Zlib Compression
const zlib = require('zlib');
const { Readable, Transform, pipeline } = require('stream');
const prisma = require('../config/prisma');
const { TelemetryRepository } = require('../models/mongoose/AquiferTelemetry');

class ExportService {
  static async streamGzipTelemetryReport(sessionId, res) {
    const telemetry = await TelemetryRepository.findBySession(sessionId, { page: 1, limit: 1000 });
    const sessionMeta = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: { user: { select: { username: true, fullName: true, email: true } } }
    });

    const reportPayload = {
      reportType: 'GROUNDWATER_AQUIFER_AUDIT_REPORT',
      generatedAt: new Date().toISOString(),
      institution: 'AquaQuest / AquaFlow Hydrological Educational Platform',
      sessionMetadata: sessionMeta,
      telemetryRecordsCount: telemetry.total,
      telemetryData: telemetry.items
    };

    const jsonString = JSON.stringify(reportPayload, null, 2);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Disposition', `attachment; filename="aquaflow-audit-${sessionId}.json.gz"`);

    const readable = Readable.from([jsonString]);
    const gzip = zlib.createGzip({ level: 9 });

    pipeline(readable, gzip, res, (err) => {
      if (err) {
        console.error('[ExportService] Gzip pipeline streaming error:', err);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to compress and stream report' });
        }
      }
    });
  }

  static async streamCsvTelemetryReport(sessionId, res) {
    const telemetry = await TelemetryRepository.findBySession(sessionId, { page: 1, limit: 1000 });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="aquaflow-telemetry-${sessionId}.csv"`);

    const csvHeader =
      'Turn,Depth_mbgl,Darcy_Gradient,Soil_Moisture_Pct,EC_uScm,Fluoride_mgL,Agri_Extraction_MCM,Dom_Extraction_MCM,Ind_Extraction_MCM,Stress_Category\n';
    res.write(csvHeader);

    const transformStream = new Transform({
      objectMode: true,
      transform(record, encoding, callback) {
        const row =
          [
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

  /**
   * Teacher Classroom Impact CSV Stream (Transform Stream over Relational Data)
   */
  static async streamClassroomCohortCsv(classroomId, res) {
    const classroom = await prisma.classroom.findUnique({
      where: { id: classroomId },
      include: {
        students: {
          include: {
            student: {
              select: {
                username: true,
                fullName: true,
                email: true,
                waterConservationScore: true,
                totalXp: true,
                level: true,
                gameSessions: { select: { sustainabilityScore: true, status: true } },
                quizAttempts: { select: { score: true, totalQuestions: true, passed: true } }
              }
            }
          }
        }
      }
    });

    const rows = (classroom?.students || []).map(({ student }) => {
      const avgSim =
        student.gameSessions.length > 0
          ? (student.gameSessions.reduce((a, b) => a + b.sustainabilityScore, 0) / student.gameSessions.length).toFixed(1)
          : '0.0';
      const passedCount = student.quizAttempts.filter((q) => q.passed).length;
      return {
        fullName: student.fullName,
        username: student.username,
        email: student.email,
        score: student.waterConservationScore,
        xp: student.totalXp,
        level: student.level,
        gamesPlayed: student.gameSessions.length,
        avgSustainability: avgSim,
        quizzesPassed: passedCount
      };
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="cohort-${classroom?.code || classroomId}-report.csv"`);
    res.write('Full_Name,Username,Email,Conservation_Score,XP,Level,Games_Played,Avg_Sustainability,Quizzes_Passed\n');

    const transformStream = new Transform({
      objectMode: true,
      transform(item, enc, cb) {
        const csvLine =
          [
            `"${(item.fullName || '').replace(/"/g, '""')}"`,
            item.username,
            item.email,
            item.score,
            item.xp,
            item.level,
            item.gamesPlayed,
            item.avgSustainability,
            item.quizzesPassed
          ].join(',') + '\n';
        cb(null, csvLine);
      }
    });

    pipeline(Readable.from(rows), transformStream, res, (err) => {
      if (err) {
        console.error('[ExportService] Cohort CSV stream error:', err);
      }
    });
  }

  /**
   * Unit I: Compress a JSON simulation replay snapshot with Zlib Gzip
   */
  static compressSnapshot(snapshotObject) {
    return new Promise((resolve, reject) => {
      try {
        const rawJson = JSON.stringify(snapshotObject || {});
        zlib.gzip(Buffer.from(rawJson, 'utf-8'), { level: 6 }, (err, compressedBuffer) => {
          if (err) return reject(err);
          resolve(compressedBuffer);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Unit I: Decompress a Gzip replay Buffer back into JSON
   */
  static decompressSnapshot(gzipBuffer) {
    return new Promise((resolve, reject) => {
      zlib.gunzip(gzipBuffer, (err, uncompressedBuffer) => {
        if (err) return reject(err);
        try {
          resolve(JSON.parse(uncompressedBuffer.toString('utf-8')));
        } catch (parseErr) {
          reject(parseErr);
        }
      });
    });
  }

  /**
   * Unit VI: Server-Side XSS-Safe SVG Stewardship Certificate Renderer
   */
  static renderCertificateSvg({
    studentName = 'Water Guardian',
    rank = 'Certified Aquifer Steward',
    score = 85,
    stars = 15,
    issuedDate = new Date().toISOString().slice(0, 10)
  }) {
    const escapeXml = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .slice(0, 64);

    const safeName = escapeXml(studentName);
    const safeRank = escapeXml(rank);
    const safeScore = escapeXml(`${score}/100`);
    const safeStars = escapeXml(`${stars} Golden Dewdrops`);
    const safeDate = escapeXml(issuedDate);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560" role="img" aria-label="AquaQuest Stewardship Certificate for ${safeName}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#061428"/>
      <stop offset="55%" stop-color="#0b243b"/>
      <stop offset="100%" stop-color="#06282a"/>
    </linearGradient>
    <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2dd4bf"/>
      <stop offset="50%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="900" height="560" rx="26" fill="url(#bgGrad)"/>
  <rect x="18" y="18" width="864" height="524" rx="18" fill="none" stroke="url(#goldBorder)" stroke-width="4"/>
  <rect x="30" y="30" width="840" height="500" rx="14" fill="none" stroke="#1e293b" stroke-width="1.5"/>

  <text x="450" y="84" text-anchor="middle" fill="#2dd4bf" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="4">AQUAQUEST : GUARDIANS OF THE HIDDEN AQUIFER</text>
  <text x="450" y="130" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="36" font-weight="700">Certificate of Hydrological Stewardship</text>
  <line x1="250" y1="150" x2="650" y2="150" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>

  <text x="450" y="198" text-anchor="middle" fill="#94a3b8" font-family="Segoe UI, Arial, sans-serif" font-size="16">This honour certifies that</text>
  <text x="450" y="256" text-anchor="middle" fill="#fde047" font-family="Georgia, serif" font-size="44" font-weight="700">${safeName}</text>
  <line x1="210" y1="274" x2="690" y2="274" stroke="#fbbf24" stroke-opacity="0.35" stroke-width="1.5"/>

  <text x="450" y="316" text-anchor="middle" fill="#cbd5e1" font-family="Segoe UI, Arial, sans-serif" font-size="16">has demonstrated verified mastery in groundwater conservation, Darcy recharge modeling,</text>
  <text x="450" y="342" text-anchor="middle" fill="#cbd5e1" font-family="Segoe UI, Arial, sans-serif" font-size="16">aquifer pollution remediation, and sustainable watershed management.</text>

  <rect x="90" y="378" width="220" height="68" rx="12" fill="#0f172a" stroke="#1e293b"/>
  <text x="200" y="404" text-anchor="middle" fill="#94a3b8" font-family="Segoe UI, Arial, sans-serif" font-size="11">ECO-RANK</text>
  <text x="200" y="428" text-anchor="middle" fill="#2dd4bf" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700">${safeRank}</text>

  <rect x="340" y="378" width="220" height="68" rx="12" fill="#0f172a" stroke="#1e293b"/>
  <text x="450" y="404" text-anchor="middle" fill="#94a3b8" font-family="Segoe UI, Arial, sans-serif" font-size="11">STEWARDSHIP INDEX</text>
  <text x="450" y="428" text-anchor="middle" fill="#fbbf24" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700">${safeScore} | ${safeStars}</text>

  <rect x="590" y="378" width="220" height="68" rx="12" fill="#0f172a" stroke="#1e293b"/>
  <text x="700" y="404" text-anchor="middle" fill="#94a3b8" font-family="Segoe UI, Arial, sans-serif" font-size="11">DATE OF ISSUE</text>
  <text x="700" y="428" text-anchor="middle" fill="#38bdf8" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="700">${safeDate}</text>

  <text x="450" y="492" text-anchor="middle" fill="#64748b" font-family="Segoe UI, Arial, sans-serif" font-size="12">Grounded in CGWB 2025 Dynamic Ground Water Principles • AquaQuest INT222 Platform</text>
</svg>`;
  }

  /**
   * Print-Ready A4 Hydrological Intelligence HTML Report (integrated from Jalrakshakk reportingEngine)
   */
  static async renderSessionPrintableHtml(sessionId, requesterId, requesterRole) {
    const session = await prisma.gameSession.findUnique({
      where: { id: sessionId },
      include: {
        user: { select: { fullName: true, username: true } },
        turns: { orderBy: { turnNumber: 'asc' } }
      }
    });
    if (!session) return null;
    if (!requesterId || (session.userId !== requesterId && requesterRole !== 'ADMIN')) return null;

    const esc = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = (session.turns || [])
      .map(
        (t) => `<tr>
          <td>Turn ${t.turnNumber}</td>
          <td>${esc(t.season)}</td>
          <td>${Number(t.waterTableMbgl).toFixed(1)} mbgl</td>
          <td>${Number(t.stageOfExtraction).toFixed(1)}%</td>
          <td>${Math.round(t.waterQualityTds)} mg/L</td>
          <td><strong>${Number(t.sustainabilityScore).toFixed(1)}</strong></td>
          <td>${esc(t.narrative)}</td>
        </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Hydrological Audit Report - ${esc(session.scenarioId || session.mode)}</title>
<style>
  @page { size: A4; margin: 1.5cm; }
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 28px; line-height: 1.5; }
  .head { border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; }
  .brand { font-size: 13px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 1px; }
  h1 { margin: 4px 0; font-size: 22px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; background: #f8fafc; }
  .kpi small { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; }
  .kpi strong { font-size: 18px; color: #0f766e; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 20px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px; text-align: left; }
  th { background: #f1f5f9; color: #334155; }
  .foot { border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 11px; color: #64748b; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">AquaQuest &times; JalRakshak Hydrological Report</div>
      <h1>Watershed Session: ${esc(session.scenarioId || session.mode)}</h1>
      <div>Steward: <strong>${esc(session.user?.fullName || session.user?.username)}</strong> &bull; Status: ${esc(session.status)}</div>
    </div>
    <div style="text-align:right;font-size:11px;color:#64748b;">
      Generated: ${new Date().toISOString().slice(0, 10)}<br/>
      Turns Recorded: ${session.turns?.length || 0}
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><small>Water Table</small><strong>${Number(session.currentWaterTable).toFixed(1)} mbgl</strong></div>
    <div class="kpi"><small>Stage of Extraction</small><strong>${Number(session.stageOfExtraction).toFixed(1)}%</strong></div>
    <div class="kpi"><small>Water Quality TDS</small><strong>${Math.round(session.waterQualityTds)} mg/L</strong></div>
    <div class="kpi"><small>Sustainability Index</small><strong>${Number(session.sustainabilityScore).toFixed(1)} / 100</strong></div>
  </div>
  <table>
    <thead><tr><th>Turn</th><th>Season</th><th>Depth</th><th>SOE</th><th>TDS</th><th>Score</th><th>Observation</th></tr></thead>
    <tbody>${rowsHtml || '<tr><td colspan="7">Initial baseline recorded.</td></tr>'}</tbody>
  </table>
  <div class="foot">
    Educational simulation telemetry grounded in CGWB mass-balance principles; not a real-world field monitoring forecast.
    <button onclick="window.print()" style="float:right;padding:4px 10px;">Print A4 Report</button>
  </div>
</body>
</html>`;
  }
}

module.exports = ExportService;
