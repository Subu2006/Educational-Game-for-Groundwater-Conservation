// server/tests/zipIntegrations.test.js
// Verifies integrated modules from aquaquest-groundwater-conservation projects:
// Telemetry HTTP Microservice, Node Callbacks, Zlib Replay Roundtrip, SVG Certificate,
// Dr. Jal Socratic Mode, RWH Tank Sizing, Drop-by-Drop API, & Standalone HTML Serving
const http = require('http');
const request = require('supertest');
const { app, server, io, wss } = require('../server');
const prisma = require('../config/prisma');
const gameEvents = require('../services/gameEventManager');
const ExportService = require('../services/exportService');
const { createTelemetryHttpServer } = require('../services/httpTelemetryMicroservice');

describe('Integrated AquaQuest Features & INT222 Modules Test Suite', () => {
  let studentToken = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: 'student@aquaflow.edu', password: 'Student@123' });
    expect(loginRes.status).toBe(200);
    studentToken = loginRes.body.token;
  });

  afterAll(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    await prisma.$disconnect();
    io.close();
    wss.close();
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('Unit I: GameEventManager publish() Node callback & getRecentEvents()', (done) => {
    gameEvents.publish(
      'HYDRO_INTEGRATION_TEST_EVENT',
      { basin: 'Surya Nagar', note: 'Callback check' },
      (err, record) => {
        expect(err).toBeNull();
        expect(record.type).toBe('HYDRO_INTEGRATION_TEST_EVENT');
        const recent = gameEvents.getRecentEvents(5);
        expect(recent.some((e) => e.type === 'HYDRO_INTEGRATION_TEST_EVENT')).toBe(true);
        done();
      }
    );
  });

  test('Unit II: Core Node httpTelemetryMicroservice serves /health, /events and 404', async () => {
    const telemetryServer = createTelemetryHttpServer();
    await new Promise((resolve) => telemetryServer.listen(0, resolve));
    const port = telemetryServer.address().port;

    const getJson = (reqPath) =>
      new Promise((resolve, reject) => {
        http
          .get(`http://127.0.0.1:${port}${reqPath}`, (res) => {
            let body = '';
            res.on('data', (c) => (body += c));
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
          })
          .on('error', reject);
      });

    try {
      const health = await getJson('/health');
      expect(health.status).toBe(200);
      expect(health.body.status).toBe('UP');

      const eventsRes = await getJson('/events');
      expect(eventsRes.status).toBe(200);
      expect(Array.isArray(eventsRes.body.events)).toBe(true);

      const missing = await getJson('/does-not-exist');
      expect(missing.status).toBe(404);
    } finally {
      await new Promise((resolve) => telemetryServer.close(resolve));
    }
  });

  test('Unit I: Zlib compressSnapshot/decompressSnapshot roundtrip & REST endpoint', async () => {
    const sample = { chapter: 'Neel Coast', depthMbgl: 18.4, stars: 3 };
    const compressed = await ExportService.compressSnapshot(sample);
    const restored = await ExportService.decompressSnapshot(compressed);
    expect(restored).toEqual(sample);

    const apiRes = await request(app)
      .post('/api/v1/export/replay/compress-check')
      .send(sample);
    expect(apiRes.status).toBe(200);
    expect(apiRes.body.verifiedRoundtrip).toBe(true);
    expect(apiRes.body.snapshot.chapter).toBe('Neel Coast');
  });

  test('Unit VI: Server-Side SVG Certificate renders & sanitizes XSS characters', async () => {
    const readSvg = (res) =>
      res.text || (Buffer.isBuffer(res.body) ? res.body.toString('utf-8') : String(res.body || ''));

    const res = await request(app)
      .get('/api/v1/export/certificates/Aarav%20Patel.svg?stars=15&score=95');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/svg+xml');
    const svg = readSvg(res);
    expect(svg).toContain('<svg');
    expect(svg).toContain('Aarav Patel');
    expect(svg).toContain('15 Golden Dewdrops');

    const xssRes = await request(app)
      .get('/api/v1/export/certificates/%3Cscript%3Ealert(1)%3C%2Fscript%3E.svg');
    expect(xssRes.status).toBe(200);
    expect(readSvg(xssRes)).not.toContain('<script>');
  });

  test('Unit VI: Dr. Jal Socratic RAG mode & RWH Tank Sizing endpoint work cleanly', async () => {
    const aiRes = await request(app)
      .post('/api/v1/ai-advisor/ask')
      .send({
        question: 'Why does concrete urban pavement hurt aquifers?',
        mode: 'socratic',
        preferredProvider: 'local',
        context: { currentWaterTable: 28, stageOfExtraction: 105 }
      });
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.mode).toBe('socratic');
    expect(aiRes.body.mentorPersona).toContain('Dr. Jal');
    expect(aiRes.body.answer.length).toBeGreaterThan(30);
    expect(aiRes.body.answer).toContain('?');

    const rwhRes = await request(app)
      .post('/api/v1/simulation/rwh-calculate')
      .send({ roofAreaM2: 200, rainfallMm: 850, surfaceType: 'CONCRETE' });
    expect(rwhRes.status).toBe(200);
    expect(rwhRes.body.harvestableLitres).toBe(144500);
    expect(rwhRes.body.recommendedTankLitres).toBeGreaterThan(0);
  });

  test('Drop-by-Drop completion API records progress, XP & achievements', async () => {
    const completeRes = await request(app)
      .post('/api/v1/learning/drop-by-drop/complete')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        levelId: 5,
        levelName: 'Basin Zero',
        starsEarned: 3,
        dropsSaved: 120,
        toxicPurified: 0,
        totalStarsCollected: 15
      });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.xpEarned).toBeGreaterThan(0);

    const progRes = await request(app)
      .get('/api/v1/learning/drop-by-drop/progress')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.completedLevels['5']).toBe(3);
  });

  test('Standalone offline HTML5 editions are exposed via /standalone/*', async () => {
    const [dropHtml, aquaHtml] = await Promise.all([
      request(app).get('/standalone/drop_by_drop_aquifer_game.html'),
      request(app).get('/standalone/aquaquest_live_platform.html')
    ]);
    expect(dropHtml.status).toBe(200);
    expect(dropHtml.text).toContain('Drop by Drop');
    expect(aquaHtml.status).toBe(200);
    expect(aquaHtml.text).toContain('AquaQuest');
  });

  test('PRANA: Living Oasis (Sanctuary) API saves runs, awards badge & populates leaderboard', async () => {
    const runRes = await request(app)
      .post('/api/v1/learning/sanctuary/complete')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mode: 'CAMPAIGN',
        score: 4850,
        wavesCleared: 5,
        aquiferHealth: 100,
        peakCombo: 7,
        litersEquivalent: 425000,
        sanctuaryAwakened: true
      });
    expect(runRes.status).toBe(200);
    expect(runRes.body.xpEarned).toBeGreaterThanOrEqual(150);

    const lbRes = await request(app).get('/api/v1/learning/sanctuary/leaderboard');
    expect(lbRes.status).toBe(200);
    expect(Array.isArray(lbRes.body.leaderboard)).toBe(true);
    expect(lbRes.body.leaderboard.some((r) => r.score >= 4850 && r.sanctuaryAwakened)).toBe(true);
  });
});
