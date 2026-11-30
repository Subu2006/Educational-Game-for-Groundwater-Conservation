// server/tests/jalrakshakIntegrations.test.js
// Verifies JalRakshak integrated features:
// 1. Refresh Token Rotation + Replay Attack Revocation + Logout Revocation
// 2. Scientific Volumetric Water Balance & Crop Draft Engine
// 3. Immutable XP Audit Ledger & unlockKnowledgeCard (+20 XP idempotency)
// 4. Server-Verified Daily/Weekly Challenges (Criteria enforcement + Claim)
// 5. Print-Ready A4 HTML Session Report & IDOR Protection
const request = require('supertest');
const { app, server, io, wss } = require('../server');
const prisma = require('../config/prisma');

describe('JalRakshak Integrated Security, Hydrology & Gamification Suite', () => {
  const uniqueSuffix = Date.now();
  const testUserCreds = {
    username: `hydrotester_${uniqueSuffix}`,
    email: `hydrotester_${uniqueSuffix}@aquaflow.edu`,
    password: 'StrongPassword@123',
    fullName: 'Hydrology Integration Tester',
    role: 'STUDENT'
  };

  let accessToken = '';
  let otherStudentToken = '';
  let createdUserId = '';
  let ownedSessionId = '';

  beforeAll(async () => {
    const otherLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: 'student@aquaflow.edu', password: 'Student@123' });
    expect(otherLogin.status).toBe(200);
    otherStudentToken = otherLogin.body.token;
  });

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.delete({ where: { id: createdUserId } }).catch(() => {});
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
    await prisma.$disconnect();
    io.close();
    wss.close();
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('1. Auth Refresh Token Rotation detects token reuse replay attacks and revokes family', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(testUserCreds);
    expect(regRes.status).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    expect(regRes.body.refreshToken).toBeTruthy();
    accessToken = regRes.body.token;
    createdUserId = regRes.body.user.id;
    const rt1 = regRes.body.refreshToken;

    // First refresh rotates rt1 -> rt2
    const refreshRes1 = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 });
    expect(refreshRes1.status).toBe(200);
    expect(refreshRes1.body.token).toBeTruthy();
    const rt2 = refreshRes1.body.refreshToken;
    expect(rt2).toBeTruthy();
    expect(rt2).not.toBe(rt1);

    // Replay attack using already-rotated rt1 -> 401 & revokes entire family
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 });
    expect(replayRes.status).toBe(401);

    // rt2 should also now be revoked because family lockdown triggered
    const compromisedRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt2 });
    expect(compromisedRes.status).toBe(401);

    // Re-login cleanly and verify logout revokes issued refresh token
    const relogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: testUserCreds.email, password: testUserCreds.password });
    expect(relogin.status).toBe(200);
    accessToken = relogin.body.token;
    const rt3 = relogin.body.refreshToken;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({});
    expect(logoutRes.status).toBe(200);

    const postLogoutRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt3 });
    expect(postLogoutRefresh.status).toBe(401);
  });

  test('2. Volumetric Water Balance conserves rainfall mass & scores Drip+Millets above Flood+Sugarcane', async () => {
    const floodRes = await request(app)
      .post('/api/v1/simulation/water-balance')
      .send({
        soilType: 'HARD_ROCK',
        rainfallMm: 600,
        irrigationMethod: 'FLOOD',
        crops: [{ crop: 'SUGARCANE', hectares: 120 }],
        interventions: { checkDamsCount: 0, percolationTanksCount: 0, farmPondsCount: 0, rooftopRWHUnits: 0 }
      });
    expect(floodRes.status).toBe(200);
    expect(floodRes.body.success).toBe(true);

    const r = floodRes.body.rainfall;
    const massDiff = Math.abs(r.runoffVolumeM3 + r.infiltrationVolumeM3 + r.evaporativeLossesM3 - r.totalVolumeM3);
    expect(massDiff).toBeLessThan(1.0);

    const dripRes = await request(app)
      .post('/api/v1/simulation/water-balance')
      .send({
        soilType: 'HARD_ROCK',
        rainfallMm: 850,
        irrigationMethod: 'DRIP',
        crops: [{ crop: 'MILLETS', hectares: 120 }],
        interventions: { checkDamsCount: 4, percolationTanksCount: 2, farmPondsCount: 4, rooftopRWHUnits: 80 }
      });
    expect(dripRes.status).toBe(200);
    expect(dripRes.body.extraction.waterSavingsM3).toBeGreaterThan(0);
    expect(dripRes.body.sustainability.totalScore).toBeGreaterThan(floodRes.body.sustainability.totalScore);
  });

  test('3. Knowledge Card unlock increments +20 XP once and logs an immutable XPTransaction ledger row', async () => {
    const meBefore = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meBefore.status).toBe(200);
    const xpBefore = meBefore.body.user.totalXp;

    const unlock1 = await request(app)
      .post('/api/v1/learning/knowledge-cards/unlock')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ cardCode: 'BAOLI_STEPWELL', sourceType: 'EASTER_EGG' });
    expect(unlock1.status).toBe(200);
    expect(unlock1.body.newlyUnlocked).toBe(true);

    const unlock2 = await request(app)
      .post('/api/v1/learning/knowledge-cards/unlock')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ cardCode: 'BAOLI_STEPWELL', sourceType: 'EASTER_EGG' });
    expect(unlock2.status).toBe(200);
    expect(unlock2.body.newlyUnlocked).toBe(false);

    const meAfter = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meAfter.body.user.totalXp).toBe(xpBefore + 20);

    const ledgerRes = await request(app)
      .get('/api/v1/analytics/xp-ledger')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(ledgerRes.status).toBe(200);
    const cardEntries = ledgerRes.body.transactions.filter(
      (t) => t.sourceType === 'CARD' && t.sourceId === 'BAOLI_STEPWELL'
    );
    expect(cardEntries.length).toBe(1);
    expect(cardEntries[0].amount).toBe(20);
  });

  test('4. Server-Verified Challenge blocks premature claim (400) and awards XP after verified policy execution', async () => {
    const listRes = await request(app)
      .get('/api/v1/learning/challenges')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.challenges)).toBe(true);

    const policyChallenge = listRes.body.challenges.find((c) => Array.isArray(c.criteria?.requirePolicyAny));
    expect(policyChallenge).toBeTruthy();

    const joinRes = await request(app)
      .post(`/api/v1/learning/challenges/${policyChallenge.id}/join`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(joinRes.status).toBe(200);

    // Premature verify attempt must fail with 400
    const prematureRes = await request(app)
      .post(`/api/v1/learning/challenges/${policyChallenge.id}/verify`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(prematureRes.status).toBe(400);
    expect(prematureRes.body.passed).toBe(false);

    // Execute a genuine simulation turn enacting the required policy
    const startRes = await request(app)
      .post('/api/v1/simulation/start')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ mode: 'SANDBOX' });
    expect(startRes.status).toBe(201);
    ownedSessionId = startRes.body.state.id;

    const requiredPolicy = policyChallenge.criteria.requirePolicyAny[0];
    const turnRes = await request(app)
      .post('/api/v1/simulation/turn')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ sessionId: ownedSessionId, selectedPolicies: [requiredPolicy] });
    expect(turnRes.status).toBe(200);

    // Now challenge verification succeeds and records CHALLENGE XPTransaction
    const verifyRes = await request(app)
      .post(`/api/v1/learning/challenges/${policyChallenge.id}/verify`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.passed).toBe(true);
    expect(verifyRes.body.xpReward).toBe(policyChallenge.xpReward);

    // Duplicate claim fails cleanly with 409
    const dupRes = await request(app)
      .post(`/api/v1/learning/challenges/${policyChallenge.id}/verify`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(dupRes.status).toBe(409);
  });

  test('5. Printable A4 Session HTML Report serves session owner and blocks IDOR cross-student access', async () => {
    expect(ownedSessionId).toBeTruthy();

    const ownerReport = await request(app)
      .get(`/api/v1/export/sessions/${ownedSessionId}/report.html`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(ownerReport.status).toBe(200);
    expect(ownerReport.headers['content-type']).toContain('text/html');
    expect(ownerReport.text).toContain('Hydrological Report');
    expect(ownerReport.text).toContain('Turn 1');

    // Different student cannot access another student's printable report (IDOR protection)
    const idorAttempt = await request(app)
      .get(`/api/v1/export/sessions/${ownedSessionId}/report.html`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(idorAttempt.status).toBe(404);
  });
});
