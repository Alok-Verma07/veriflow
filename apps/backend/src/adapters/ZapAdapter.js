import { AdapterLimits } from '../../../../packages/shared/src/constants.js';
import { normalizeZap } from './normalizers/zap.js';
import { PermanentAdapterError, TransientAdapterError, AdapterAbortedError } from './errors.js';

/**
 * OWASP ZAP baseline scan (spider + passive scan, no active attacks) against
 * the run's target URL. Talks to a ZAP daemon over its REST API; in Docker
 * that's the `zap` service from docker-compose.yml.
 *   ZAP_API_URL  default http://localhost:8080
 *   ZAP_API_KEY  must match the daemon's api.key
 */
const sleep = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new AdapterAbortedError('cancelled')); }, { once: true });
});

export class ZapAdapter {
  constructor({
    apiUrl = process.env.ZAP_API_URL || 'http://localhost:8080',
    apiKey = process.env.ZAP_API_KEY || '',
    pollMs = 2000,
    passiveWaitMs = 60_000,
  } = {}) {
    this.apiUrl = apiUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.pollMs = pollMs;
    this.passiveWaitMs = passiveWaitMs;
  }

  async call(path, params, signal) {
    const url = new URL(`${this.apiUrl}${path}`);
    for (const [k, v] of Object.entries(params ?? {})) url.searchParams.set(k, String(v));
    let res;
    try {
      res = await fetch(url, {
        headers: this.apiKey ? { 'X-ZAP-API-Key': this.apiKey } : {},
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
      });
    } catch (e) {
      if (signal?.aborted) throw new AdapterAbortedError('cancelled');
      throw new TransientAdapterError(`ZAP API unreachable at ${this.apiUrl}: ${e.cause?.code ?? e.message}`);
    }
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) throw new PermanentAdapterError('ZAP rejected the API key (check ZAP_API_KEY)');
    if (!res.ok) throw new TransientAdapterError(`ZAP API ${path} returned ${res.status}: ${body.message ?? ''}`);
    return body;
  }

  async execute({ targetUrl, config = {}, signal }) {
    if (!/^https?:\/\//.test(String(targetUrl ?? ''))) {
      throw new PermanentAdapterError('targetUrl must be an http(s) URL');
    }
    const lim = AdapterLimits.ZAP.spiderMinutes;
    const spiderMinutes = Number.isInteger(config.spiderMinutes) && config.spiderMinutes >= lim.min && config.spiderMinutes <= lim.max
      ? config.spiderMinutes : lim.default;

    await this.call('/JSON/core/action/accessUrl/', { url: targetUrl, followRedirects: true }, signal);
    const { scan: scanId } = await this.call('/JSON/spider/action/scan/', { url: targetUrl, recurse: true, subtreeOnly: true }, signal);

    const stopSpider = () => this.call('/JSON/spider/action/stop/', { scanId }).catch(() => {});
    try {
      const deadline = Date.now() + spiderMinutes * 60_000;
      for (;;) {
        const { status } = await this.call('/JSON/spider/view/status/', { scanId }, signal);
        if (Number(status) >= 100) break;
        if (Date.now() >= deadline) { await stopSpider(); break; }
        await sleep(this.pollMs, signal);
      }

      // Let the passive scanner finish the pages the spider fetched.
      const passiveDeadline = Date.now() + this.passiveWaitMs;
      for (;;) {
        const { recordsToScan } = await this.call('/JSON/pscan/view/recordsToScan/', {}, signal);
        if (Number(recordsToScan) === 0 || Date.now() >= passiveDeadline) break;
        await sleep(this.pollMs, signal);
      }

      const { alerts } = await this.call('/JSON/core/view/alerts/', { baseurl: targetUrl, start: 0, count: 2000 }, signal);
      return normalizeZap(alerts ?? []);
    } catch (e) {
      if (signal?.aborted) {
        await stopSpider();
        throw new AdapterAbortedError('cancelled');
      }
      throw e;
    } finally {
      await this.call('/JSON/spider/action/removeScan/', { scanId }).catch(() => {});
    }
  }
}
