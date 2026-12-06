import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import { PlaywrightAdapter } from '../../src/adapters/PlaywrightAdapter.js';
import { TrivyAdapter } from '../../src/adapters/TrivyAdapter.js';
import { AdapterAbortedError } from '../../src/adapters/errors.js';

let server;
let baseUrl;

beforeAll(async () => {
  // a server that never answers, so the page load hangs until we cancel
  server = http.createServer(() => {});
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

describe('cancellation', () => {
  it('Playwright: rejects immediately if already aborted', async () => {
    const ac = new AbortController();
    ac.abort();
    await expect(
      new PlaywrightAdapter().execute({ runId: 't', targetUrl: baseUrl, config: {}, signal: ac.signal })
    ).rejects.toBeInstanceOf(AdapterAbortedError);
  });

  it('Playwright: stops quickly when aborted mid-run', async () => {
    const ac = new AbortController();
    const start = Date.now();
    setTimeout(() => ac.abort(), 2000);
    await expect(
      new PlaywrightAdapter().execute({ runId: 't', targetUrl: baseUrl, config: {}, signal: ac.signal })
    ).rejects.toBeInstanceOf(AdapterAbortedError);
    expect(Date.now() - start).toBeLessThan(10_000);
  }, 30_000);

  it('Trivy: rejects immediately if already aborted', async () => {
    const ac = new AbortController();
    ac.abort();
    await expect(
      new TrivyAdapter().execute({ runId: 't', targetUrl: 'x', config: { scanTarget: 'alpine:3.19' }, signal: ac.signal })
    ).rejects.toBeInstanceOf(AdapterAbortedError);
  });

  it('Trivy: kills the process when aborted mid-run', async () => {
    const ac = new AbortController();
    const start = Date.now();
    setTimeout(() => ac.abort(), 200);
    await expect(
      new TrivyAdapter().execute({ runId: 't', targetUrl: 'x', config: { scanTarget: 'alpine:3.19' }, signal: ac.signal })
    ).rejects.toBeInstanceOf(AdapterAbortedError);
    expect(Date.now() - start).toBeLessThan(5000);
  }, 30_000);
});