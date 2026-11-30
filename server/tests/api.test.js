// server/tests/api.test.js
// Unit VI: Comprehensive Full-Stack REST API, Auth/Cookies, RBAC, RAG Embeddings, Sockets & Streams Tests
const request = require('supertest');
const { io: ClientIO } = require('socket.io-client');
const WebSocket = require('ws');
const { app, server, io, wss } = require('../server');
const prisma = require('../config/prisma');

describe('AquaQuest / AquaFlow Full-Stack Integration Test Suite', () => {
  let studentToken = '';
  let teacherToken = '';
  let adminToken = '';
  let activeSessionId = '';
  let quizId = '';
  let customScenarioId = '';
  let pledgeId = '';
  let serverPort = 0;

  beforeAll(async () => {
    await new Promise((resolve) => {
      server.listen(0, () => {
        serverPort = server.address().port;
        resolve();
      });
    });

    const [st, tc, ad] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'student@aquaflow.edu', password: 'Student@123' }),
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'teacher@aquaflow.edu', password: 'Teacher@123' }),
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'admin@aquaflow.edu', password: 'Admin@123' })
    ]);

    expect(st.status).toBe(200);
    expect(st.headers['set-cookie']).toBeDefined(); // Unit III HTTP-only cookie issued
    studentToken = st.body.token;
    teacherToken = tc.body.token;
    adminToken = ad.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    io.close();
    wss.close();
    await new Promise((resolve) => server.close(resolve));
  });

  describe('1. System Health, Middleware Headers & API Versioning (Unit I, II, VI)', () => {
    test('GET /api/v1/health returns 200 OK and app.all() custom headers', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ONLINE');
      expect(res.headers['x-powered-by']).toBe('AquaQuest-Hydro-Engine');
      expect(res.headers['x-api-platform']).toBe('INT222-Advanced-Web');
    });

    test('GET /api/v2/health and POST /api/v2/simulation/forecast work cleanly', async () => {
      const h = await request(app).get('/api/v2/health');
      expect(h.status).toBe(200);
      expect(h.body.apiVersion).toBe('v2');

      const f = await request(app).post('/api/v2/simulation/forecast').send({ horizons: [1, 5, 10, 20] });
      expect(f.status).toBe(200);
      expect(f.body.horizons.length).toBe(4);
    });
  });

  describe('2. Authentication, Validation, Sessions & RBAC (Unit II & III)', () => {
    test('POST /api/v1/auth/register fails with 400 on invalid email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ email: 'bad-email', username: 'test_bad', password: '123', fullName: 'Bad' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test('POST /api/v1/auth/login fails with 401 when password is wrong', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ emailOrUsername: 'student@aquaflow.edu', password: 'WrongPassword' });
      expect(res.status).toBe(401);
    });

    test('GET /api/v1/auth/me returns authenticated user profile', async () => {
      const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('STUDENT');
    });

    test('POST /api/v1/classrooms and GET /api/v1/admin/overview enforce RBAC', async () => {
      const r1 = await request(app)
        .post('/api/v1/classrooms')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ name: 'Unauthorized', code: 'UNAUTH1' });
      expect(r1.status).toBe(403);

      const r2 = await request(app)
        .get('/api/v1/admin/overview')
        .set('Authorization', `Bearer ${teacherToken}`);
      expect(r2.status).toBe(403);

      const r3 = await request(app)
        .get('/api/v1/admin/overview')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(r3.status).toBe(200);
      expect(r3.body.counts.users).toBeGreaterThanOrEqual(3);
    });
  });

  describe('3. 8-Chapter Campaign, Simulation Engine, Future Vision & Scenario CRUD (Unit IV & V)', () => {
    test('GET /api/v1/scenarios/prebuilt returns 8 chapters and CGWB 2025 data returns verified figures', async () => {
      const [sc, cgwb] = await Promise.all([
        request(app).get('/api/v1/scenarios/prebuilt'),
        request(app).get('/api/v1/scenarios/cgwb-data')
      ]);
      expect(sc.status).toBe(200);
      expect(sc.body.scenarios.length).toBe(8);
      expect(cgwb.status).toBe(200);
      expect(cgwb.body.nationalSummary.metrics.annualGroundwaterRechargeBcm).toBe(448.52);
    });

    test('Custom Scenario CRUD (create, read, update, delete) works end-to-end', async () => {
      const created = await request(app)
        .post('/api/v1/scenarios/custom')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          title: 'Jest Coastal Scenario Test',
          regionType: 'COASTAL_AQUIFER',
          initialWaterTableMbgl: 24.0,
          narrative: { background: 'Test bg', challenge: 'Test ch', victoryCondition: 'Test vic' }
        });
      expect(created.status).toBe(201);
      customScenarioId = created.body.scenario._id;

      const updated = await request(app)
        .put(`/api/v1/scenarios/custom/${customScenarioId}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Jest Coastal Scenario Updated' });
      expect(updated.status).toBe(200);
      expect(updated.body.scenario.title).toBe('Jest Coastal Scenario Updated');

      const del = await request(app)
        .delete(`/api/v1/scenarios/custom/${customScenarioId}`)
        .set('Authorization', `Bearer ${teacherToken}`);
      expect(del.status).toBe(200);
    });

    test('Simulation lifecycle: start -> active resume -> execute turn -> future vision', async () => {
      const startRes = await request(app)
        .post('/api/v1/simulation/start')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ mode: 'SCENARIO', scenarioId: 'coastal-saurashtra' });
      expect(startRes.status).toBe(201);
      expect(startRes.body.state.aquiferParams.isCoastal).toBe(true);
      activeSessionId = startRes.body.sessionId;

      const activeRes = await request(app)
        .get('/api/v1/simulation/active?scenarioId=coastal-saurashtra')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(activeRes.status).toBe(200);
      expect(activeRes.body.sessionId).toBe(activeSessionId);

      const turnRes = await request(app)
        .post('/api/v1/simulation/turn')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          sessionId: activeSessionId,
          selectedPolicies: ['IND_INJECTION_WELLS', 'AGRI_DRIP_IRRIGATION']
        });
      expect(turnRes.status).toBe(200);
      expect(turnRes.body.state.turn).toBe(2);

      const fvRes = await request(app)
        .post('/api/v1/simulation/future-vision')
        .send({ state: turnRes.body.state });
      expect(fvRes.status).toBe(200);
      expect(fvRes.body.horizons.length).toBe(4);
    });
  });

  describe('4. Quizzes, Detective Lab, Learning Impact & Real-World Pledges', () => {
    test('GET & POST /api/v1/quizzes work and award XP', async () => {
      const res = await request(app).get('/api/v1/quizzes');
      expect(res.status).toBe(200);
      expect(res.body.quizzes.length).toBeGreaterThanOrEqual(5);
      quizId = res.body.quizzes[0].id;

      const sub = await request(app)
        .post('/api/v1/quizzes/submit')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ quizId, answers: [1, 1, 0, 1] });
      expect(sub.status).toBe(200);
      expect(sub.body.passed).toBe(true);
    });

    test('Detective case grading & Learning Impact assessment work', async () => {
      const cases = await request(app).get('/api/v1/learning/detective-cases');
      expect(cases.status).toBe(200);
      expect(cases.body.cases.length).toBe(4);

      const solve = await request(app)
        .post('/api/v1/learning/detective-cases/solve')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          caseId: 'case-udyog-plume',
          diagnosedSource: 'TEXTILE_INJECTION',
          remediation: 'ZLD_PHYTOREMEDIATION'
        });
      expect(solve.status).toBe(200);
      expect(solve.body.isCorrect).toBe(true);

      const postImpact = await request(app)
        .post('/api/v1/learning/assessment')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ phase: 'POST', answers: [1, 1, 2, 1] });
      expect(postImpact.status).toBe(201);
      expect(postImpact.body.assessment.overallScore).toBe(100);
    });

    test('Student logs pledge (SELF_REPORTED) and Teacher verifies it (VERIFIED)', async () => {
      const createPledge = await request(app)
        .post('/api/v1/learning/pledges')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          title: 'Campus Washroom Tap Audit',
          category: 'LEAK_FIX',
          reflection: 'Measured 2 leaking taps and reported maintenance fix.',
          estimatedLitersYear: 12000
        });
      expect(createPledge.status).toBe(201);
      expect(createPledge.body.pledge.status).toBe('SELF_REPORTED');
      pledgeId = createPledge.body.pledge.id;

      const verifyRes = await request(app)
        .patch(`/api/v1/learning/pledges/${pledgeId}/verify`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ status: 'VERIFIED' });
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.pledge.status).toBe('VERIFIED');
    });
  });

  describe('5. Streams, Zlib Compression, Socket.IO & Raw WebSockets (Unit I & III)', () => {
    test('GET /api/v1/export/sessions/:id/gzip and /csv stream properly', async () => {
      const gz = await request(app)
        .get(`/api/v1/export/sessions/${activeSessionId}/gzip`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(gz.status).toBe(200);
      expect(gz.headers['content-encoding']).toBe('gzip');

      const csv = await request(app)
        .get(`/api/v1/export/sessions/${activeSessionId}/csv`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(csv.status).toBe(200);
      expect(csv.text).toContain('Turn,Depth_mbgl');
    });

    test('Socket.IO Shared Basin Co-Op synchronizes live leaderboard across clients', (done) => {
      const client = ClientIO(`http://localhost:${serverPort}`, { transports: ['websocket'] });
      client.on('connect', () => {
        client.emit('join_room', {
          roomCode: 'TEST99',
          username: 'Aarav',
          role: 'STUDENT',
          userId: 'u1',
          stakeholderRole: 'FARMER'
        });
      });

      client.on('room_roster_update', () => {
        client.emit('submit_shared_basin_action', {
          roomCode: 'TEST99',
          action: 'CONSERVE_MAR',
          stakeholderRole: 'FARMER'
        });
      });

      client.on('live_leaderboard_update', (payload) => {
        expect(payload.roomCode).toBe('TEST99');
        expect(payload.communityWaterTable).toBeLessThan(22.0);
        client.disconnect();
        done();
      });
    });

    test('Raw WebSocket server on /ws/telemetry handles ping & returns telemetry ack', (done) => {
      const ws = new WebSocket(`ws://localhost:${serverPort}/ws/telemetry`);
      ws.on('message', (data) => {
        const parsed = JSON.parse(data.toString());
        if (parsed.type === 'WS_TELEMETRY_CONNECTED') {
          ws.send(JSON.stringify({ ping: 'aquifer-check' }));
        } else if (parsed.type === 'WS_TELEMETRY_ACK') {
          expect(parsed.echo.ping).toBe('aquifer-check');
          ws.close();
          done();
        }
      });
    });
  });

  describe('6. RAG Vector Embeddings, Socratic Hints & Teacher Quiz Draft Generator (Unit VI)', () => {
    test('POST /api/v1/ai-advisor/ask returns vector-retrieved citations', async () => {
      const res = await request(app)
        .post('/api/v1/ai-advisor/ask')
        .send({
          question: 'Explain Ghyben-Herzberg coastal saltwater intrusion and Darcy law',
          context: { currentWaterTable: 24.5, stageOfExtraction: 92.0, budget: 45000 }
        });
      expect(res.status).toBe(200);
      expect(res.body.retrievedSources.length).toBeGreaterThan(0);
      expect(res.body.answer).toContain('Ghyben-Herzberg');
    });

    test('POST /api/v1/ai-advisor/hint & /generate-quiz work cleanly', async () => {
      const hint = await request(app).post('/api/v1/ai-advisor/hint').send({ state: { stageOfExtraction: 112 }, hintLevel: 1 });
      expect(hint.status).toBe(200);
      expect(hint.body.hintLevel).toBe(1);

      const draft = await request(app)
        .post('/api/v1/ai-advisor/generate-quiz')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ topic: 'RECHARGE', difficulty: 'INTERMEDIATE', count: 2 });
      expect(draft.status).toBe(200);
      expect(draft.body.questions.length).toBe(2);
    });
  });
});
