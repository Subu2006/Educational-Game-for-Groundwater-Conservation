// server/tests/api.test.js
// Unit VI: Automated REST API, Validation, and Simulation Unit Testing
const request = require('supertest');
const { app } = require('../server');
const prisma = require('../config/prisma');

describe('AquaFlow Full-Stack Integration & Unit Test Suite', () => {
  let studentToken = '';
  let teacherToken = '';
  let studentId = '';
  let activeSessionId = '';
  let quizId = '';

  beforeAll(async () => {
    // Authenticate with seeded student
    const studentRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        emailOrUsername: 'student@aquaflow.edu',
        password: 'Student@123'
      });
    expect(studentRes.status).toBe(200);
    studentToken = studentRes.body.token;
    studentId = studentRes.body.user.id;

    // Authenticate with seeded teacher
    const teacherRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        emailOrUsername: 'teacher@aquaflow.edu',
        password: 'Teacher@123'
      });
    expect(teacherRes.status).toBe(200);
    teacherToken = teacherRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('1. System Health & Core Modules (Unit I & II)', () => {
    test('GET /api/v1/health returns 200 OK and service metadata', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ONLINE');
      expect(res.body.service).toContain('AquaFlow');
    });
  });

  describe('2. Authentication, Validation, and RBAC (Unit II & III)', () => {
    test('POST /api/v1/auth/register fails with 400 when invalid email is provided', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email-format',
          username: 'test_user_bad',
          password: '123', // Too short
          fullName: 'Test Bad'
        });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Validation failed');
    });

    test('POST /api/v1/auth/login fails with 401 when password is incorrect', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          emailOrUsername: 'student@aquaflow.edu',
          password: 'WrongPassword'
        });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    test('GET /api/v1/auth/me returns authenticated user profile', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('student@aquaflow.edu');
      expect(res.body.user.role).toBe('STUDENT');
    });

    test('POST /api/v1/classrooms enforces RBAC: Student receives 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/v1/classrooms')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          name: 'Unauthorized Room',
          code: 'UNAUTH1',
          description: 'Should fail'
        });
      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Forbidden');
    });
  });

  describe('3. Groundwater Hydrological Simulation Engine (Core Game)', () => {
    test('GET /api/v1/simulation/policies returns all available policy interventions', async () => {
      const res = await request(app).get('/api/v1/simulation/policies');
      expect(res.status).toBe(200);
      expect(res.body.policies.length).toBeGreaterThan(5);
      const dripPolicy = res.body.policies.find((p) => p.id === 'AGRI_DRIP_IRRIGATION');
      expect(dripPolicy).toBeDefined();
      expect(dripPolicy.waterSavedMcm).toBeGreaterThan(10);
    });

    test('POST /api/v1/simulation/start creates a new game session and initial state', async () => {
      const res = await request(app)
        .post('/api/v1/simulation/start')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          mode: 'SANDBOX',
          customParams: { initialWaterTable: 25.0 }
        });
      expect(res.status).toBe(201);
      expect(res.body.sessionId).toBeDefined();
      expect(res.body.state.currentWaterTable).toBe(25.0);
      expect(res.body.state.turn).toBe(1);
      activeSessionId = res.body.sessionId;
    });

    test('POST /api/v1/simulation/turn advances turn, updates water balance, and persists state', async () => {
      const res = await request(app)
        .post('/api/v1/simulation/turn')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          sessionId: activeSessionId,
          selectedPolicies: ['AGRI_DRIP_IRRIGATION', 'IND_CHECK_DAMS_WATERSHED']
        });
      expect(res.status).toBe(200);
      expect(res.body.state.turn).toBe(2);
      expect(res.body.state.enactedPolicies).toContain('AGRI_DRIP_IRRIGATION');
      expect(typeof res.body.state.currentWaterTable).toBe('number');
      expect(res.body.state.sustainabilityScore).toBeGreaterThan(0);
    });
  });

  describe('4. Interactive Quizzes & Knowledge Checks', () => {
    test('GET /api/v1/quizzes returns educational quizzes', async () => {
      const res = await request(app).get('/api/v1/quizzes');
      expect(res.status).toBe(200);
      expect(res.body.quizzes.length).toBeGreaterThan(0);
      quizId = res.body.quizzes[0].id;
    });

    test('POST /api/v1/quizzes/submit grades student answers and awards XP', async () => {
      const res = await request(app)
        .post('/api/v1/quizzes/submit')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          quizId,
          answers: [1, 1, 0, 1] // Answers to quiz questions
        });
      expect(res.status).toBe(200);
      expect(res.body.totalQuestions).toBeGreaterThan(0);
      expect(typeof res.body.score).toBe('number');
      expect(res.body.reviewDetails.length).toBe(res.body.totalQuestions);
    });
  });

  describe('5. Node.js Streams and Zlib Compression Export (Unit I)', () => {
    test('GET /api/v1/export/sessions/:id/gzip streams compressed audit report', async () => {
      const res = await request(app)
        .get(`/api/v1/export/sessions/${activeSessionId}/gzip`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.headers['content-encoding']).toBe('gzip');
      expect(res.headers['content-type']).toContain('application/json');
    });

    test('GET /api/v1/export/sessions/:id/csv streams CSV telemetry records', async () => {
      const res = await request(app)
        .get(`/api/v1/export/sessions/${activeSessionId}/csv`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('Turn,Depth_mbgl');
    });
  });

  describe('6. AI Learning Assistant & Heuristic Knowledge Base (Unit VI)', () => {
    test('POST /api/v1/ai-advisor/ask returns grounded hydrological guidance', async () => {
      const res = await request(app)
        .post('/api/v1/ai-advisor/ask')
        .send({
          question: 'What is Darcy law and specific yield?',
          context: { currentWaterTable: 24.5, stageOfExtraction: 92.0, budget: 45000 }
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.answer).toContain("Darcy's Law");
      expect(res.body.scenarioReview).toBeDefined();
    });
  });
});
