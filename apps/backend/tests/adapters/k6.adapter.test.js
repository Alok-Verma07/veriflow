import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { normalizeK6 } from '../../src/adapters/normalizers/k6.js';
import { K6Adapter } from '../../src/adapters/K6Adapter.js';

const opts = { targetUrl: 'https://example.com/', vus: 5, durationSeconds: 30, p95Ms: 1000 };
const summary = (p95, failed, count = 150) => ({
  metrics: {
    http_req_duration: { avg: p95 / 2, min: 10, med: p95 / 2, max: p95 * 1.5, 'p(90)': p95 * 0.9, 'p(95)': p95, 'p(99)': p95 * 1.2 },
    http_req_failed: { value: failed, passes: 0, fails: count },
    http_reqs: { count, rate: count / 30 },
  },
});

describe('normalizeK6', () => {
  it('reports only an INFO summary for a healthy run', () => {
    const findings = normalizeK6(summary(200, 0), opts);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ toolName: 'k6', category: 'performance', severity: 'INFO', ruleId: 'k6-summary' });
    expect(findings[0].evidence).toContain('p95 200 ms');
  });

  it('flags slow p95 as MEDIUM, and HIGH past twice the budget', () => {
    expect(normalizeK6(summary(1500, 0), opts)[1]).toMatchObject({ severity: 'MEDIUM', ruleId: 'k6-p95-latency' });
    expect(normalizeK6(summary(2500, 0), opts)[1]).toMatchObject({ severity: 'HIGH', ruleId: 'k6-p95-latency' });
  });

  it('flags error rates above 1% (HIGH above 5%)', () => {
    expect(normalizeK6(summary(100, 0.02), opts)[1]).toMatchObject({ severity: 'MEDIUM', ruleId: 'k6-error-rate' });
    expect(normalizeK6(summary(100, 0.5), opts)[1]).toMatchObject({ severity: 'HIGH', ruleId: 'k6-error-rate' });
  });

  it('flags a run where no request completed', () => {
    expect(normalizeK6(summary(0, 0, 0), opts)[1]).toMatchObject({ severity: 'HIGH', ruleId: 'k6-no-requests' });
  });
});

let hasK6 = true;
try { execFileSync('k6', ['version'], { stdio: 'ignore' }); } catch { hasK6 = false; }

describe.skipIf(!hasK6)('K6Adapter (real k6 binary)', () => {
  let server;
  let targetUrl;
  beforeAll(async () => {
    server = http.createServer((req, res) => setTimeout(() => res.end('ok'), 5));
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    targetUrl = `http://127.0.0.1:${server.address().port}/`;
  });
  afterAll(() => new Promise((r) => server.close(r)));

  it('runs a short load test and returns a summary finding', async () => {
    const findings = await new K6Adapter().execute({ targetUrl, config: { vus: 2, durationSeconds: 5 }, signal: new AbortController().signal });
    expect(findings[0]).toMatchObject({ toolName: 'k6', severity: 'INFO', ruleId: 'k6-summary' });
    expect(findings[0].evidence).toMatch(/2 VUs for 5s · \d+ requests/);
    expect(findings).toHaveLength(1);
  }, 60_000);

  it('stops when the run is cancelled', async () => {
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 1000);
    await expect(new K6Adapter().execute({ targetUrl, config: { vus: 1, durationSeconds: 30 }, signal: ac.signal }))
      .rejects.toMatchObject({ name: 'AdapterAbortedError' });
  }, 30_000);
});
