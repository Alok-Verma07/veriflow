import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { PlaywrightAdapter } from '../../src/adapters/PlaywrightAdapter.js';

const html = readFileSync(new URL('./fixtures/site/index.html', import.meta.url), 'utf8');
let server;
let baseUrl;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

describe('PlaywrightAdapter', () => {
  it('detects the known problems on the fixture page', async () => {
    const findings = await new PlaywrightAdapter().execute({
      runId: 'test',
      targetUrl: baseUrl,
      config: {},
      signal: new AbortController().signal,
    });

    const categories = findings.map((f) => f.category);
    expect(categories).toContain('js-error');
    expect(categories).toContain('console-error');
    expect(categories).toContain('broken-image');
    expect(categories).toContain('http-error');
    expect(categories).toContain('broken-link');

    for (const f of findings) {
      expect(f.toolName).toBe('playwright');
      expect(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']).toContain(f.severity);
    }
  }, 60_000);
});