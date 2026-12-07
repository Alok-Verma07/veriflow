import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { normalizeZap } from '../../src/adapters/normalizers/zap.js';
import { ZapAdapter } from '../../src/adapters/ZapAdapter.js';

const alerts = JSON.parse(readFileSync(new URL('./fixtures/zap-alerts.json', import.meta.url), 'utf8'));

describe('normalizeZap', () => {
  const findings = normalizeZap(alerts);

  it('groups alerts per rule and drops false positives', () => {
    expect(findings).toHaveLength(3);
    expect(findings.map((f) => f.ruleId)).toEqual(['zap-10038', 'zap-10010', 'zap-10027']);
    expect(findings.some((f) => f.title.includes('Cross Site Scripting'))).toBe(false);
  });

  it('maps ZAP risk to severity and strips HTML', () => {
    const [csp, cookie, info] = findings;
    expect([csp.severity, cookie.severity, info.severity]).toEqual(['MEDIUM', 'LOW', 'INFO']);
    expect(csp.title).toBe('Content Security Policy (CSP) Header Not Set (CWE-693)');
    expect(csp.evidence).toContain('https://example.com/\nhttps://example.com/about');
    expect(csp.remediation).not.toMatch(/<p>/);
    expect(cookie.evidence).toContain('(param: session)');
    for (const f of findings) {
      expect(f.toolName).toBe('zap');
      expect(f.category).toBe('web-alert');
    }
  });
});

describe('ZapAdapter against a fake ZAP API', () => {
  let server;
  let apiUrl;
  const calls = [];
  let spiderPolls = 0;
  let requireKey = 'secret';

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://x');
      calls.push(url.pathname);
      const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
      if (req.headers['x-zap-api-key'] !== requireKey) return send(403, { code: 'bad_api_key' });
      switch (url.pathname) {
        case '/JSON/core/action/accessUrl/': return send(200, { Result: 'OK' });
        case '/JSON/spider/action/scan/': spiderPolls = 0; return send(200, { scan: '7' });
        case '/JSON/spider/view/status/': return send(200, { status: String(Math.min(100, ++spiderPolls * 50)) });
        case '/JSON/pscan/view/recordsToScan/': return send(200, { recordsToScan: '0' });
        case '/JSON/core/view/alerts/': return send(200, { alerts: url.searchParams.get('baseurl') === 'https://example.com/' ? alerts : [] });
        default: return send(200, { Result: 'OK' });
      }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    apiUrl = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => new Promise((r) => server.close(r)));

  it('spiders, waits for passive scan and returns normalized alerts', async () => {
    calls.length = 0;
    const adapter = new ZapAdapter({ apiUrl, apiKey: 'secret', pollMs: 5 });
    const findings = await adapter.execute({ targetUrl: 'https://example.com/', config: {}, signal: new AbortController().signal });
    expect(findings).toHaveLength(3);
    expect(calls).toContain('/JSON/spider/view/status/');
    expect(calls).toContain('/JSON/pscan/view/recordsToScan/');
    expect(calls.at(-1)).toBe('/JSON/spider/action/removeScan/');
  });

  it('fails permanently on a wrong API key', async () => {
    const adapter = new ZapAdapter({ apiUrl, apiKey: 'wrong', pollMs: 5 });
    await expect(adapter.execute({ targetUrl: 'https://example.com/', signal: new AbortController().signal }))
      .rejects.toMatchObject({ isPermanent: true });
  });

  it('fails transiently when ZAP is unreachable', async () => {
    const adapter = new ZapAdapter({ apiUrl: 'http://127.0.0.1:1', pollMs: 5 });
    await expect(adapter.execute({ targetUrl: 'https://example.com/', signal: new AbortController().signal }))
      .rejects.toMatchObject({ isPermanent: false, name: 'TransientAdapterError' });
  });

  it('aborts when the run is cancelled', async () => {
    const ac = new AbortController();
    ac.abort();
    const adapter = new ZapAdapter({ apiUrl, apiKey: 'secret', pollMs: 5 });
    await expect(adapter.execute({ targetUrl: 'https://example.com/', signal: ac.signal }))
      .rejects.toMatchObject({ name: 'AdapterAbortedError' });
  });
});
