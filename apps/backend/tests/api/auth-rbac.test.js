import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { ErrorCode, Role } from '@ao/shared';
import { FAKE_ID, bearer, makeApp, tokenFor } from './helpers.js';

mongoose.set('bufferCommands', false);

describe('auth and RBAC (no database needed)', () => {
  const { app } = makeApp();

  it('health and docs are public', async () => {
    expect((await request(app).get('/api/health')).status).toBe(200);
    const spec = await request(app).get('/api/docs.json');
    expect(spec.status).toBe(200);
    expect(spec.body.paths['/api/runs']).toBeDefined();
    expect((await request(app).get('/api/docs/')).status).toBe(200);
  });

  it('401 without a token', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(ErrorCode.UNAUTHORIZED);
  });

  it('401 with a tampered or alg=none token', async () => {
    const forged = jwt.sign({ sub: FAKE_ID, role: Role.ADMIN }, 'wrong-secret');
    expect((await request(app).get('/api/projects').set(bearer(forged))).status).toBe(401);
    const none = jwt.sign({ sub: FAKE_ID, role: Role.ADMIN }, null, { algorithm: 'none' });
    expect((await request(app).get('/api/projects').set(bearer(none))).status).toBe(401);
  });

  it('TESTER gets 403 on Admin-only routes', async () => {
    const tester = bearer(tokenFor(Role.TESTER));
    const create = await request(app).post('/api/projects').set(tester).send({ name: 'x' });
    expect(create.status).toBe(403);
    expect(create.body.error.code).toBe(ErrorCode.FORBIDDEN);
    expect((await request(app).post(`/api/projects/${FAKE_ID}/targets`).set(tester).send({ url: 'https://example.com' })).status).toBe(403);
    expect((await request(app).delete(`/api/projects/${FAKE_ID}`).set(tester)).status).toBe(403);
  });

  it('validates run requests before touching the DB', async () => {
    const res = await request(app).post('/api/runs').set(bearer(tokenFor(Role.TESTER))).send({ adapterType: 'NMAP' });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['projectId', 'targetId', 'adapterType', 'idempotencyKey']));
  });

  it('malformed JSON and unknown routes use the error envelope', async () => {
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    const missing = await request(app).get('/api/nope');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe(ErrorCode.NOT_FOUND);
  });
});
