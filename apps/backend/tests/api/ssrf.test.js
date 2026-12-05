import dns from 'node:dns';
import { afterEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { ErrorCode, Role } from '@ao/shared';
import { isBlockedIp } from '../../src/middleware/ipRanges.js';
import { assertSafeUrl } from '../../src/middleware/ssrf.middleware.js';
import { FAKE_ID, bearer, makeApp, tokenFor } from './helpers.js';

mongoose.set('bufferCommands', false); // these tests must never touch the DB

const mockDns = (...addresses) =>
  vi.spyOn(dns.promises, 'lookup').mockResolvedValue(addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 })));

afterEach(() => vi.restoreAllMocks());

describe('isBlockedIp', () => {
  it.each([
    '127.0.0.1', '127.255.255.254', '10.0.0.5', '172.16.0.1', '172.31.255.255', '192.168.1.1',
    '169.254.169.254', '0.0.0.0', '100.64.0.1', '::1', '::', 'fe80::1', 'fd00::1',
    '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:169.254.169.254', 'not-an-ip',
  ])('blocks %s', (ip) => expect(isBlockedIp(ip)).toBe(true));

  it.each(['93.184.216.34', '8.8.8.8', '172.32.0.1', '2606:4700:4700::1111'])('allows %s', (ip) => expect(isBlockedIp(ip)).toBe(false));
});

describe('assertSafeUrl', () => {
  it('accepts a public hostname and normalizes it', async () => {
    mockDns('93.184.216.34');
    await expect(assertSafeUrl('https://Example.com/path')).resolves.toMatchObject({ url: 'https://example.com/path', addresses: ['93.184.216.34'] });
  });

  it.each(['ftp://example.com', 'file:///etc/passwd', 'gopher://example.com', 'javascript:alert(1)'])('rejects protocol %s', async (url) => {
    await expect(assertSafeUrl(url)).rejects.toMatchObject({ status: 400, code: ErrorCode.SSRF_BLOCKED });
  });

  it('rejects a hostname that resolves to a private IP (DNS trick)', async () => {
    mockDns('10.1.2.3');
    await expect(assertSafeUrl('http://internal.attacker.test')).rejects.toMatchObject({ status: 400, code: ErrorCode.SSRF_BLOCKED });
  });

  it('rejects when ANY resolved address is private', async () => {
    mockDns('93.184.216.34', '127.0.0.1');
    await expect(assertSafeUrl('http://mixed.test')).rejects.toMatchObject({ code: ErrorCode.SSRF_BLOCKED });
  });

  it('rejects IPv6 loopback literal and embedded credentials', async () => {
    await expect(assertSafeUrl('http://[::1]:8080/')).rejects.toMatchObject({ code: ErrorCode.SSRF_BLOCKED });
    await expect(assertSafeUrl('http://user:pw@example.com')).rejects.toMatchObject({ code: ErrorCode.SSRF_BLOCKED });
  });

  it('rejects unresolvable hosts and garbage', async () => {
    vi.spyOn(dns.promises, 'lookup').mockRejectedValue(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' }));
    await expect(assertSafeUrl('http://nope.invalid')).rejects.toMatchObject({ status: 400, code: ErrorCode.VALIDATION_ERROR });
    await expect(assertSafeUrl('not a url')).rejects.toMatchObject({ status: 400, code: ErrorCode.VALIDATION_ERROR });
  });
});

describe('POST /api/projects/:id/targets blocks SSRF with HTTP 400', () => {
  const { app } = makeApp();
  const admin = bearer(tokenFor(Role.ADMIN));

  it.each([
    'http://127.0.0.1',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.1:8080',
    'http://192.168.0.10',
    'http://[::1]/',
    'http://0x7f000001/', // hex form of 127.0.0.1, WHATWG URL normalizes it
  ])('%s → 400 SSRF_BLOCKED', async (url) => {
    const res = await request(app).post(`/api/projects/${FAKE_ID}/targets`).set(admin).send({ url });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ErrorCode.SSRF_BLOCKED);
  });

  it('localhost resolving to loopback → 400', async () => {
    mockDns('127.0.0.1', '::1');
    const res = await request(app).post(`/api/projects/${FAKE_ID}/targets`).set(admin).send({ url: 'http://localhost:3000' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(ErrorCode.SSRF_BLOCKED);
  });
});
