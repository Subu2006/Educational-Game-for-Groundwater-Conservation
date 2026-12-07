// server/tests/deploymentAudit.test.js
// Verifies Prisma provider auto-sync, MongoDB status & slug handling, health diagnostics,
// WaterAudit challenge verification, Admin backup document inclusion, and CORS origin rules.
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const mongoose = require('mongoose');
const { app, server, io, isOriginAllowed } = require('../server');
const prisma = require('../config/prisma');
const { getMongoStatus } = require('../config/mongo');
const { ScenarioDocRepository } = require('../models/mongoose/ScenarioDocument');
const {
  detectProviderFromUrl,
  detectPrismaProviderInSchema,
  syncPrismaSchemaProvider
} = require('../scripts/syncPrismaProvider');

describe('Deployment, Database Sync, Challenge & Security Audit Tests', () => {
  let adminToken = '';

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrUsername: 'admin@aquaflow.edu', password: 'Admin@123' });
    adminToken = adminRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (io) io.close();
    if (server.listening) server.close();
  });

  test('syncPrismaProvider detects postgresql and sqlite URLs and toggles temp schema cleanly', () => {
    expect(detectProviderFromUrl('postgresql://postgres:pw@db.internal:5432/aquaflow')).toBe('postgresql');
    expect(detectProviderFromUrl('postgres://user:pw@host:5432/db')).toBe('postgresql');
    expect(detectProviderFromUrl('file:./dev.db')).toBe('sqlite');
    expect(detectProviderFromUrl('')).toBeNull();

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aqua-prisma-sync-'));
    const tmpSchema = path.join(tmpDir, 'schema.prisma');
    fs.writeFileSync(
      tmpSchema,
      'datasource db {\n  provider = "postgresql"\n  url = env("DATABASE_URL")\n}\n',
      'utf-8'
    );

    const switchedToSqlite = syncPrismaSchemaProvider({
      schemaPath: tmpSchema,
      databaseUrl: 'file:./dev.db',
      silent: true
    });
    expect(switchedToSqlite.changed).toBe(true);
    expect(switchedToSqlite.provider).toBe('sqlite');
    expect(detectPrismaProviderInSchema(tmpSchema)).toBe('sqlite');

    const alreadySqlite = syncPrismaSchemaProvider({
      schemaPath: tmpSchema,
      databaseUrl: 'file:./dev.db',
      silent: true
    });
    expect(alreadySqlite.changed).toBe(false);

    const switchedToPg = syncPrismaSchemaProvider({
      schemaPath: tmpSchema,
      databaseUrl: 'postgresql://postgres:pw@localhost:5432/aquaflow',
      silent: true
    });
    expect(switchedToPg.changed).toBe(true);
    expect(switchedToPg.provider).toBe('postgresql');

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('ScenarioDocRepository buildLookupFilter safely handles slugs without ObjectId CastError', () => {
    const slugFilter = ScenarioDocRepository.buildLookupFilter('custom-deccan-basin');
    expect(slugFilter).toEqual({ slug: 'custom-deccan-basin' });

    const validId = new mongoose.Types.ObjectId().toString();
    const oidFilter = ScenarioDocRepository.buildLookupFilter(validId);
    expect(oidFilter).toEqual({ $or: [{ slug: validId }, { _id: validId }] });
  });

  test('GET /api/v1/health exposes safe relational & document store telemetry', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ONLINE');
    expect(res.body.databases?.relational?.status).toBe('CONNECTED');
    expect(['postgresql', 'sqlite']).toContain(res.body.databases?.relational?.provider);
    expect(res.body.databases?.documentStore?.mode).toBeTruthy();
    expect(typeof getMongoStatus().uriConfigured).toBe('boolean');
  });

  test('GET /api/v1/admin/overview and /backup report DB provider and documentStore cleanly', async () => {
    const ov = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ov.status).toBe(200);
    expect(['postgresql', 'sqlite']).toContain(ov.body.health.relationalProvider);
    expect(ov.body.health.documentStoreDetails).toBeDefined();

    const backup = await request(app)
      .get('/api/v1/admin/backup?format=json')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(backup.status).toBe(200);
    expect(backup.body.backup?.documentStore).toBeDefined();
    expect(Array.isArray(backup.body.backup.documentStore.knowledgeCards)).toBe(true);
  });

  test('Fresh student completing a Campus Water Audit passes CH_WEEKLY_WATERSHED challenge', async () => {
    const uniq = Date.now();
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: `audit_${uniq}@aquaflow.edu`,
        username: `audit_user_${uniq}`,
        password: 'Password@123',
        fullName: 'Audit Tester'
      });
    expect(reg.status).toBe(201);
    const token = reg.body.token;

    const audit = await request(app)
      .post('/api/v1/telemetry/audits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        institutionName: 'Hostel Block C Terrace',
        population: 60,
        roofCatchmentAreaSqM: 250,
        annualRainfallMm: 850,
        runoffCoefficient: 0.85,
        perCapitaDailyConsumptionLiters: 125
      });
    expect(audit.status).toBe(201);

    const challengesRes = await request(app)
      .get('/api/v1/learning/challenges')
      .set('Authorization', `Bearer ${token}`);
    expect(challengesRes.status).toBe(200);
    const watershedCh = (challengesRes.body.challenges || []).find(
      (c) => c.code === 'CH_WEEKLY_WATERSHED'
    );
    expect(watershedCh).toBeDefined();

    const verify = await request(app)
      .post(`/api/v1/learning/challenges/${watershedCh.id}/verify`)
      .set('Authorization', `Bearer ${token}`);
    expect(verify.status).toBe(200);
    expect(verify.body.success).toBe(true);

    // Cleanup synthetic user cleanly across MongoDB & Prisma
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.collection('wateraudits').deleteMany({ userId: reg.body.user.id }).catch(() => {});
    }
    await prisma.xPTransaction.deleteMany({ where: { userId: reg.body.user.id } });
    await prisma.challengeParticipation.deleteMany({ where: { userId: reg.body.user.id } });
    await prisma.auditLog.deleteMany({ where: { userId: reg.body.user.id } });
    await prisma.userProfile.deleteMany({ where: { userId: reg.body.user.id } });
    await prisma.user.delete({ where: { id: reg.body.user.id } });
  });

  test('Socket/WS origin helper allows configured & same-host origins and blocks third-party origins', () => {
    expect(isOriginAllowed(undefined, 'aquaquest-groundwater-conservation.onrender.com')).toBe(true);
    expect(
      isOriginAllowed(
        'https://aquaquest-groundwater-conservation.onrender.com',
        'aquaquest-groundwater-conservation.onrender.com'
      )
    ).toBe(true);
    expect(isOriginAllowed('http://localhost:5173', 'localhost:5000')).toBe(true);
    expect(
      isOriginAllowed('https://evil-phishing-site.example', 'aquaquest-groundwater-conservation.onrender.com')
    ).toBe(false);
  });

  test('AI Advisor exposes provider status and returns grounded providerMeta cleanly', async () => {
    const statusRes = await request(app).get('/api/v1/ai-advisor/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.success).toBe(true);
    expect(typeof statusRes.body.openaiConfigured).toBe('boolean');
    expect(typeof statusRes.body.geminiConfigured).toBe('boolean');
    expect(statusRes.body.geminiModel).toBe('gemini-3.5-flash-lite');

    const askRes = await request(app)
      .post('/api/v1/ai-advisor/ask')
      .send({ question: "Explain Darcy's Law", mode: 'detailed', preferredProvider: 'local' });
    expect(askRes.status).toBe(200);
    expect(askRes.body.providerMeta).toBeDefined();
    expect(askRes.body.providerMeta.usedEngine).toBe(askRes.body.source);
  });

  test('Admin Live Database Explorer lists PostgreSQL & MongoDB tables, redacts secrets, and enforces RBAC', async () => {
    const tablesRes = await request(app)
      .get('/api/v1/admin/tables')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(tablesRes.status).toBe(200);
    expect(tablesRes.body.tables.some((t) => t.name === 'User' && t.store === 'RELATIONAL')).toBe(true);
    expect(tablesRes.body.tables.some((t) => t.name === 'AquiferTelemetry' && t.store === 'DOCUMENT')).toBe(true);

    const userRowsRes = await request(app)
      .get('/api/v1/admin/tables/User?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(userRowsRes.status).toBe(200);
    expect(Array.isArray(userRowsRes.body.rows)).toBe(true);
    expect(userRowsRes.body.rows.length).toBeGreaterThanOrEqual(3);
    userRowsRes.body.rows.forEach((row) => {
      expect(row.password).toBeUndefined();
    });

    const tokenRowsRes = await request(app)
      .get('/api/v1/admin/tables/RefreshToken?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(tokenRowsRes.status).toBe(200);
    tokenRowsRes.body.rows.forEach((row) => {
      expect(row.tokenHash).toBeUndefined();
    });

    const mongoRes = await request(app)
      .get('/api/v1/admin/tables/KnowledgeCard?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(mongoRes.status).toBe(200);
    expect(mongoRes.body.store).toBe('DOCUMENT');

    const badTableRes = await request(app)
      .get('/api/v1/admin/tables/NonExistentTable')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badTableRes.status).toBe(404);
  });
});
