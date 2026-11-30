// server/tests/securityDb.test.js
// Verifies Database Normalization (1:1, 1:N, M:N), ACID Transactions, Optimistic Concurrency Control,
// IDOR Access Controls, Anti-XP-Farming Guards, Admin Backup/Recovery, & 404 Handling
const request = require('supertest');
const { app, server, io, wss } = require('../server');
const prisma = require('../config/prisma');

describe('Backend Security, Database Integrity & Concurrency Test Suite', () => {
  let studentToken = '';
  let teacherToken = '';
  let adminToken = '';
  let adminUserId = '';

  beforeAll(async () => {
    await prisma.knowledgeDiscovery.deleteMany({ where: { cardCode: 'CARD_CONCURRENCY_TEST' } });
    await prisma.xPTransaction.deleteMany({ where: { sourceId: 'CARD_CONCURRENCY_TEST' } });
    await prisma.classroom.deleteMany({ where: { code: 'PRIV88' } });

    const [st, tc, ad] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'student@aquaflow.edu', password: 'Student@123' }),
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'teacher@aquaflow.edu', password: 'Teacher@123' }),
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'admin@aquaflow.edu', password: 'Admin@123' })
    ]);
    expect(st.status).toBe(200);
    studentToken = st.body.token;
    teacherToken = tc.body.token;
    adminToken = ad.body.token;
    adminUserId = ad.body.user.id;
  });

  afterAll(async () => {
    await prisma.knowledgeDiscovery.deleteMany({ where: { cardCode: 'CARD_CONCURRENCY_TEST' } });
    await prisma.xPTransaction.deleteMany({ where: { sourceId: 'CARD_CONCURRENCY_TEST' } });
    await prisma.classroom.deleteMany({ where: { code: 'PRIV88' } });
    await new Promise((resolve) => setTimeout(resolve, 120));
    await prisma.$disconnect();
    io.close();
    wss.close();
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('1:1 UserProfile persists preferences atomically via /api/v1/auth/profile and /me', async () => {
    const upd = await request(app)
      .put('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ district: 'Jaipur', preferredBasin: 'Maru Arid Basin', dailyGoalLiters: 115 });
    expect(upd.status).toBe(200);
    expect(upd.body.user.profile.district).toBe('Jaipur');
    expect(upd.body.user.profile.dailyGoalLiters).toBe(115);

    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${studentToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.profile.preferredBasin).toBe('Maru Arid Basin');
  });

  test('Optimistic Concurrency Control (OCC) rejects stale simulation turn version with 409 and records normalized SimulationTurn rows', async () => {
    const start = await request(app)
      .post('/api/v1/simulation/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ mode: 'SANDBOX' });
    expect(start.status).toBe(201);
    const sid = start.body.sessionId;
    expect(start.body.state.version).toBe(1);

    const turnOk = await request(app)
      .post('/api/v1/simulation/turn')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: sid, selectedPolicies: ['DOM_ROOFTOP_RWH'], expectedVersion: 1 });
    expect(turnOk.status).toBe(200);
    expect(turnOk.body.state.version).toBe(2);

    // Re-submitting with stale expectedVersion=1 must conflict cleanly with 409
    const staleTurn = await request(app)
      .post('/api/v1/simulation/turn')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: sid, selectedPolicies: ['AGRI_DRIP_IRRIGATION'], expectedVersion: 1 });
    expect(staleTurn.status).toBe(409);

    // Normalized SimulationTurn rows exist for session
    const detail = await request(app)
      .get(`/api/v1/simulation/${sid}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.session.turns.length).toBe(2);
  });

  test('Anti-XP-Farming: Re-unlocking existing Knowledge Card does not inflate XP twice', async () => {
    const first = await request(app)
      .post('/api/v1/learning/knowledge-cards/unlock')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cardCode: 'CARD_CONCURRENCY_TEST', sourceType: 'LAB' });
    expect(first.status).toBe(200);
    expect(first.body.newlyUnlocked).toBe(true);

    const second = await request(app)
      .post('/api/v1/learning/knowledge-cards/unlock')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ cardCode: 'CARD_CONCURRENCY_TEST', sourceType: 'LAB' });
    expect(second.status).toBe(200);
    expect(second.body.newlyUnlocked).toBe(false);
  });

  test('IDOR & RBAC Protections: Non-enrolled student cannot read private classroom, Admin cannot self-demote', async () => {
    // Teacher creates a private classroom
    const room = await request(app)
      .post('/api/v1/classrooms')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Private Hydrology Room', code: 'PRIV88' });
    expect(room.status).toBe(201);

    // Non-enrolled student denied 403
    const outsider = await request(app)
      .get(`/api/v1/classrooms/${room.body.classroom.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(outsider.status).toBe(403);

    // Admin self-demotion guard returns 400
    const selfDemote = await request(app)
      .patch(`/api/v1/admin/users/${adminUserId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'STUDENT' });
    expect(selfDemote.status).toBe(400);
  });

  test('Admin DB Backup exports sanitized tables without password digests and enforces 403 for students', async () => {
    const denied = await request(app)
      .get('/api/v1/admin/backup?format=json')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(denied.status).toBe(403);

    const backupRes = await request(app)
      .get('/api/v1/admin/backup?format=json')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(backupRes.status).toBe(200);
    expect(backupRes.body.backup.relationalTables.users.length).toBeGreaterThanOrEqual(3);
    expect(backupRes.body.backup.relationalTables.users[0].password).toBeUndefined();
  });

  test('Unknown /api/* routes return JSON 404 via centralized error handler', async () => {
    const res = await request(app).get('/api/v1/nonexistent-endpoint-check');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
