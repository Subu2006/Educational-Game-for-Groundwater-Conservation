// server/tests/securityHardening.test.js
// Verifies IDOR protections on telemetry/exports, mass-assignment blocks on scenarios,
// express-validator rejections, ADMIN registration block, & atomic concurrent classroom joins
const request = require('supertest');
const { app, server, io, wss } = require('../server');
const prisma = require('../config/prisma');

describe('Security Hardening, IDOR Protection & Atomic Concurrency Suite', () => {
  const stamp = Date.now();
  let studentAToken = '';
  let studentAId = '';
  let studentBToken = '';
  let studentBId = '';
  let teacherAToken = '';
  let teacherBToken = '';
  let teacherBId = '';
  let sessionIdA = '';
  let classroomIdA = '';
  let classroomCodeA = '';
  let customScenarioId = '';

  beforeAll(async () => {
    const [stA, tcA] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'student@aquaflow.edu', password: 'Student@123' }),
      request(app).post('/api/v1/auth/login').send({ emailOrUsername: 'teacher@aquaflow.edu', password: 'Teacher@123' })
    ]);
    expect(stA.status).toBe(200);
    expect(tcA.status).toBe(200);
    studentAToken = stA.body.token;
    studentAId = stA.body.user.id;
    teacherAToken = tcA.body.token;

    // Register isolated second student + second teacher to test cross-tenant IDOR boundaries
    const [regStB, regTcB] = await Promise.all([
      request(app).post('/api/v1/auth/register').send({
        username: `idor_st_${stamp}`,
        email: `idor_st_${stamp}@aquaflow.edu`,
        password: 'StrongPassword@123',
        fullName: 'IDOR Test Student B',
        role: 'ADMIN' // Should automatically downgrade to STUDENT!
      }),
      request(app).post('/api/v1/auth/register').send({
        username: `idor_tc_${stamp}`,
        email: `idor_tc_${stamp}@aquaflow.edu`,
        password: 'StrongPassword@123',
        fullName: 'IDOR Test Teacher B',
        role: 'TEACHER'
      })
    ]);
    expect(regStB.status).toBe(201);
    expect(regStB.body.user.role).toBe('STUDENT');
    studentBToken = regStB.body.token;
    studentBId = regStB.body.user.id;

    expect(regTcB.status).toBe(201);
    expect(regTcB.body.user.role).toBe('TEACHER');
    teacherBToken = regTcB.body.token;
    teacherBId = regTcB.body.user.id;

    // Create owned session for Student A and owned classroom for Teacher A
    const sessRes = await request(app)
      .post('/api/v1/simulation/start')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({ mode: 'SANDBOX' });
    expect(sessRes.status).toBe(201);
    sessionIdA = sessRes.body.sessionId;

    classroomCodeA = `SEC${String(stamp).slice(-5)}`;
    const roomRes = await request(app)
      .post('/api/v1/classrooms')
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ name: 'IDOR Security Cohort', code: classroomCodeA });
    expect(roomRes.status).toBe(201);
    classroomIdA = roomRes.body.classroom.id;
  });

  afterAll(async () => {
    if (classroomIdA) {
      await prisma.classroom.delete({ where: { id: classroomIdA } }).catch(() => {});
    }
    if (studentBId) {
      await prisma.user.delete({ where: { id: studentBId } }).catch(() => {});
    }
    if (teacherBId) {
      await prisma.user.delete({ where: { id: teacherBId } }).catch(() => {});
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    await prisma.$disconnect();
    io.close();
    wss.close();
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('1. IDOR Protection: Student B receives 403 on Student A telemetry & export endpoints', async () => {
    const [telRes, gzRes, csvRes] = await Promise.all([
      request(app).get(`/api/v1/telemetry/sessions/${sessionIdA}`).set('Authorization', `Bearer ${studentBToken}`),
      request(app).get(`/api/v1/export/sessions/${sessionIdA}/gzip`).set('Authorization', `Bearer ${studentBToken}`),
      request(app).get(`/api/v1/export/sessions/${sessionIdA}/csv`).set('Authorization', `Bearer ${studentBToken}`)
    ]);

    expect(telRes.status).toBe(403);
    expect(gzRes.status).toBe(403);
    expect(csvRes.status).toBe(403);

    // Owner Student A succeeds
    const ownerTel = await request(app)
      .get(`/api/v1/telemetry/sessions/${sessionIdA}`)
      .set('Authorization', `Bearer ${studentAToken}`);
    expect(ownerTel.status).toBe(200);
  });

  test('2. IDOR Protection: Teacher B receives 403 exporting Teacher A classroom CSV', async () => {
    const unauthorizedCsv = await request(app)
      .get(`/api/v1/export/classrooms/${classroomIdA}/csv`)
      .set('Authorization', `Bearer ${teacherBToken}`);
    expect(unauthorizedCsv.status).toBe(403);

    const ownerCsv = await request(app)
      .get(`/api/v1/export/classrooms/${classroomIdA}/csv`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(ownerCsv.status).toBe(200);
    expect(ownerCsv.headers['content-type']).toContain('text/csv');
  });

  test('3. Mass-assignment protection prevents overwriting scenario creatorId via PUT /scenarios/custom/:id', async () => {
    const createRes = await request(app)
      .post('/api/v1/scenarios/custom')
      .set('Authorization', `Bearer ${teacherBToken}`)
      .send({
        title: 'Protected Custom Basin',
        initialWaterTableMbgl: 20,
        narrative: { background: 'A', challenge: 'B', victoryCondition: 'C' }
      });
    expect(createRes.status).toBe(201);
    customScenarioId = createRes.body.scenario._id;

    const updateRes = await request(app)
      .put(`/api/v1/scenarios/custom/${customScenarioId}`)
      .set('Authorization', `Bearer ${teacherBToken}`)
      .send({
        title: 'Protected Custom Basin v2',
        creatorId: studentAId,
        slug: 'hijacked-slug'
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.scenario.title).toBe('Protected Custom Basin v2');
    expect(updateRes.body.scenario.creatorId).toBe(teacherBId);
    expect(updateRes.body.scenario.slug).not.toBe('hijacked-slug');

    const delRes = await request(app)
      .delete(`/api/v1/scenarios/custom/${customScenarioId}`)
      .set('Authorization', `Bearer ${teacherBToken}`);
    expect(delRes.status).toBe(200);
  });

  test('4. Request validators reject invalid water-balance, assessment, card unlock, and challenge UUID inputs', async () => {
    const [wbBad, assBad, cardBad, chBad] = await Promise.all([
      request(app).post('/api/v1/simulation/water-balance').send({ rainfallMm: -100, irrigationMethod: 'LASER' }),
      request(app)
        .post('/api/v1/learning/assessment')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ phase: 'INVALID', answers: [] }),
      request(app)
        .post('/api/v1/learning/knowledge-cards/unlock')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ cardCode: '' }),
      request(app)
        .post('/api/v1/learning/challenges/not-a-uuid/join')
        .set('Authorization', `Bearer ${studentBToken}`)
    ]);

    expect(wbBad.status).toBe(400);
    expect(assBad.status).toBe(400);
    expect(cardBad.status).toBe(400);
    expect(chBad.status).toBe(400);
  });

  test('5. Concurrent classroom joins from same student execute atomically via transaction upsert', async () => {
    const [j1, j2, j3] = await Promise.all([
      request(app)
        .post('/api/v1/classrooms/join')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ code: classroomCodeA }),
      request(app)
        .post('/api/v1/classrooms/join')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ code: classroomCodeA }),
      request(app)
        .post('/api/v1/classrooms/join')
        .set('Authorization', `Bearer ${studentBToken}`)
        .send({ code: classroomCodeA })
    ]);

    expect([200, 201]).toContain(j1.status);
    expect([200, 201]).toContain(j2.status);
    expect([200, 201]).toContain(j3.status);

    const enrolledRows = await prisma.classroomStudent.count({
      where: { classroomId: classroomIdA, studentId: studentBId }
    });
    expect(enrolledRows).toBe(1);
  });
});
