import dns from 'node:dns';
import net from 'node:net';
import { ErrorCode } from '@ao/shared';
import { HttpError } from './error.middleware.js';
import { isBlockedIp, normalizeIp } from './ipRanges.js';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

const blocked = (message, details) => new HttpError(400, ErrorCode.SSRF_BLOCKED, message, details);

/**
 * Execution-time SSRF check. Parses the URL, resolves every address for its
 * hostname and rejects the URL if ANY address is non-public.
 * @returns {Promise<{ url: string, hostname: string, addresses: string[] }>}
 */
export async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl).trim());
  } catch {
    throw new HttpError(400, ErrorCode.VALIDATION_ERROR, 'url is not a valid absolute URL');
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw blocked(`Protocol ${parsed.protocol} is not allowed; use http or https`);
  }
  if (parsed.username || parsed.password) {
    throw blocked('URLs with embedded credentials are not allowed');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname) throw new HttpError(400, ErrorCode.VALIDATION_ERROR, 'url has no hostname');

  let addresses;
  if (net.isIP(normalizeIp(hostname))) {
    addresses = [hostname];
  } else {
    try {
      const results = await dns.promises.lookup(hostname, { all: true, verbatim: true });
      addresses = results.map((r) => r.address);
    } catch {
      throw new HttpError(400, ErrorCode.VALIDATION_ERROR, `Could not resolve host ${hostname}`);
    }
    if (addresses.length === 0) throw new HttpError(400, ErrorCode.VALIDATION_ERROR, `Could not resolve host ${hostname}`);
  }

  const bad = addresses.filter(isBlockedIp);
  if (bad.length) {
    throw blocked(`Target resolves to a private or reserved address (${bad.join(', ')})`, { hostname, addresses: bad });
  }

  return { url: parsed.href, hostname, addresses };
}

/**
 * Middleware form: `ssrfGuard((req) => req.body.url)`.
 * On success sets req.safeUrl to the normalized URL.
 */
export const ssrfGuard = (getUrl) => async (req, res, next) => {
  try {
    const { url } = await assertSafeUrl(getUrl(req));
    req.safeUrl = url;
    next();
  } catch (err) {
    next(err);
  }
};
