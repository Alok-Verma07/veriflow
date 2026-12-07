// Full flow against a real MongoDB (mongodb-memory-server or MONGO_URI_TEST).
// Skipped automatically when no MongoDB can be started.
import dns from 'node:dns';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { AdapterType, ErrorCode, RunStatus } from '@ao/shared';
import { TestRun, User } from '../../src/models/index.js';
import { bearer, makeApp, startTestMongo } from './helpers.js';

const mongo = await startTestMongo();

describe.skipIf(!mongo)('API integration (MongoDB)', () => {
  let app;
  let producer;
  let admin;
  let tester;

  beforeAll(async () => {
    mongoose.set('bufferCommands', true);
    await mongoose.connect(mongo.uri);
    await mongoose.syncIndexes();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });

  beforeEach(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.syncIndexes();
    ({ app, producer } = makeApp());
    vi.spyOn(dns.promises, 'lookup').mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);

    const a = await request(app).post('/api/auth/register').send({ email: 'admin@test.local', password: 'password123' });
    expect(a.status).toBe(201);
    expect(a.body.user.role).toBe('ADMIN');
    admin = bearer(a.body.token);

    const t = await request(app).post('/api/auth/register').send({ email: 'tester@test.local', password: 'password123', role: 'ADMIN' });
    expect(t.body.user.role).toBe('TESTER'); // role is ignored for non-admin callers
    tester = bearer(t.body.token);
  });

  const setupTarget = async () => {
    const p = await request(app).post('/api/projects').set(admin).send({ name: 'Shop' });
    const tg = await request(app).post(`/api/projects/${p.body.project.id}/targets`).set(admin).send({ url: 'https://example.com' });
    expect(tg.status).toBe(201);
    return { projectId: p.body.project.id, targetId: tg.body.target.id };
  };

  it('login works and never leaks the password hash', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ADMIN@test.local', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect((await request(app).post('/api/auth/login').send({ email: 'admin@test.local', password: 'wrong-pass' })).status).toBe(401);
    const stored = await User.findOne({ email: 'admin@test.local' }).select('+passwordHash');
    expect(stored.passwordHash).not.toContain('password123');
  });

  it('project and target CRUD with RBAC', async () => {
    const { projectId } = await setupTarget();
    const list = await request(app).get('/api/projects').set(tester);
    expect(list.body.projects[0]).toMatchObject({ id: projectId, targetCount: 1 });
    const detail = await request(app).get(`/api/projects/${projectId}`).set(tester);
    expect(detail.body.project.targets).toHaveLength(1);
    expect((await request(app).post(`/api/projects/${projectId}/targets`).set(admin).send({ url: 'https://example.com' })).status).toBe(409);
  });

  it('idempotent run creation: same key → 200 with the same run and one job', async () => {
    const ids = await setupTarget();
    const body = { ...ids, adapterType: AdapterType.PLAYWRIGHT, idempotencyKey: randomUUID() };

    const first = await request(app).post('/api/runs').set(tester).send(body);
    expect(first.status).toBe(201);
    expect(first.body.run.status).toBe(RunStatus.QUEUED);
    expect(first.body.run.attemptToken).toBeUndefined();

    const again = await request(app).post('/api/runs').set(tester).send(body);
    expect(again.status).toBe(200);
    expect(again.body.run.id).toBe(first.body.run.id);
    expect(await TestRun.countDocuments()).toBe(1);
    expect(producer.jobs.size).toBe(1);
    expect(producer.jobs.get(first.body.run.id)).toMatchObject({ targetUrl: 'https://example.com/', adapterType: 'PLAYWRIGHT' });
  });

  it('concurrent double-click creates exactly one run', async () => {
    const ids = await setupTarget();
    const body = { ...ids, adapterType: AdapterType.TRIVY, idempotencyKey: randomUUID() };
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => request(app).post('/api/runs').set(tester).send(body)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.every((r) => [200, 201].includes(r.status))).toBe(true);
    expect(await TestRun.countDocuments()).toBe(1);
  });

  it('Semgrep runs SSRF-check the repository URL', async () => {
    const ids = await setupTarget();
    const blocked = await request(app).post('/api/runs').set(tester)
      .send({ ...ids, adapterType: AdapterType.SEMGREP, config: { repoUrl: 'https://127.0.0.1/repo.git' }, idempotencyKey: randomUUID() });
    expect(blocked.status).toBe(400);
    expect(blocked.body.error.code).toBe(ErrorCode.SSRF_BLOCKED);

    const missing = await request(app).post('/api/runs').set(tester)
      .send({ ...ids, adapterType: AdapterType.SEMGREP, idempotencyKey: randomUUID() });
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);

    const ok = await request(app).post('/api/runs').set(tester)
      .send({ ...ids, adapterType: AdapterType.SEMGREP, config: { repoUrl: 'https://github.com/org/repo' }, idempotencyKey: randomUUID() });
    expect(ok.status).toBe(201);
    expect(producer.jobs.get(ok.body.run.id)).toMatchObject({ adapterType: 'SEMGREP', config: { repoUrl: 'https://github.com/org/repo' } });
  });

  it('reusing a key for a different run → 409', async () => {
    const ids = await setupTarget();
    const key = randomUUID();
    await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.TRIVY, idempotencyKey: key });
    const res = await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.PLAYWRIGHT, idempotencyKey: key });
    expect(res.status).toBe(409);
  });

  it('re-checks SSRF at run time when DNS changes', async () => {
    const ids = await setupTarget();
    dns.promises.lookup.mockResolvedValue([{ address: '169.254.169.254', family: 4 }]);
    const res = await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.PLAYWRIGHT, idempotencyKey: randomUUID() });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ErrorCode.SSRF_BLOCKED);
    expect(await TestRun.countDocuments()).toBe(0);
  });

  it('cancel: QUEUED → CANCELLED (200), RUNNING → cancelRequested (202), finished → 409', async () => {
    const ids = await setupTarget();
    const mk = async () => (await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.PLAYWRIGHT, idempotencyKey: randomUUID() })).body.run.id;

    const queued = await mk();
    const c1 = await request(app).post(`/api/runs/${queued}/cancel`).set(tester);
    expect(c1.status).toBe(200);
    expect(c1.body.run.status).toBe(RunStatus.CANCELLED);
    expect(producer.jobs.has(queued)).toBe(false);

    const running = await mk();
    await TestRun.updateOne({ _id: running }, { status: RunStatus.RUNNING });
    const c2 = await request(app).post(`/api/runs/${running}/cancel`).set(tester);
    expect(c2.status).toBe(202);
    expect(c2.body.run.cancelRequested).toBe(true);

    const done = await mk();
    await TestRun.updateOne({ _id: done }, { status: RunStatus.SUCCEEDED });
    expect((await request(app).post(`/api/runs/${done}/cancel`).set(tester)).status).toBe(409);
  });

  it('lists runs and serves run detail', async () => {
    const ids = await setupTarget();
    const created = await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.TRIVY, idempotencyKey: randomUUID() });
    const list = await request(app).get(`/api/runs?projectId=${ids.projectId}`).set(tester);
    expect(list.body.runs).toHaveLength(1);
    const detail = await request(app).get(`/api/runs/${created.body.run.id}`).set(tester);
    expect(detail.body.run).toMatchObject({ status: 'QUEUED', findings: [] });
    expect((await request(app).get('/api/runs/64b7f0f0f0f0f0f0f0f0f0f0').set(tester)).status).toBe(404);
  });

  it('cannot delete a project with active runs', async () => {
    const ids = await setupTarget();
    await request(app).post('/api/runs').set(tester).send({ ...ids, adapterType: AdapterType.TRIVY, idempotencyKey: randomUUID() });
    expect((await request(app).delete(`/api/projects/${ids.projectId}`).set(admin)).status).toBe(409);
  });
});
