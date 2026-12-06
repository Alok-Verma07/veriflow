import { chromium } from 'playwright';
import { Severity } from '../../../../packages/shared/src/constants.js';
import { createNormalizedFinding } from '../../../../packages/shared/src/adapter.contract.js';
import { TransientAdapterError, AdapterAbortedError, PermanentAdapterError } from './errors.js';

export class PlaywrightAdapter {
  async execute({ targetUrl, signal }) {
    const findings = [];
    const add = (category, severity, title, evidence) =>
      findings.push(createNormalizedFinding({
        toolName: 'playwright', category, severity, title, evidence,
        remediation: 'Fix the reported issue and re-run the check.',
      }));

    if (signal.aborted) throw new AdapterAbortedError('cancelled');

    let browser;
    try {
      browser = await chromium.launch({ headless: true });
    } catch (e) {
      throw new PermanentAdapterError(`Chromium failed to launch: ${e.message}`);
    }

    const onAbort = () => browser.close().catch(() => {});
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      const page = await browser.newPage();
      page.on('response', (r) => {
        if (r.status() >= 400)
          add('http-error', r.status() >= 500 ? Severity.HIGH : Severity.MEDIUM, `HTTP ${r.status()}`, r.url());
      });
      page.on('pageerror', (e) => add('js-error', Severity.HIGH, 'Uncaught JavaScript error', e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') add('console-error', Severity.MEDIUM, 'Console error', m.text());
      });
      page.on('requestfailed', (r) =>
        add('request-failed', Severity.MEDIUM, 'Request failed', `${r.url()} ${r.failure()?.errorText ?? ''}`));

      await page.goto(targetUrl, { timeout: 30_000, waitUntil: 'networkidle' });

      const badImgs = await page.$$eval('img', (imgs) =>
        imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
      badImgs.forEach((src) => add('broken-image', Severity.LOW, 'Broken image', src));

      const links = await page.$$eval('a[href]', (as) => as.map((a) => a.href));
      for (const href of [...new Set(links)].slice(0, 50)) {
        if (!href.startsWith('http')) continue;
        try {
          const res = await page.request.head(href, { timeout: 10_000 });
          if (res.status() >= 400) add('broken-link', Severity.MEDIUM, `Broken link (${res.status()})`, href);
        } catch {
          add('broken-link', Severity.MEDIUM, 'Link unreachable', href);
        }
      }
      return findings;
    } catch (e) {
      if (signal.aborted) throw new AdapterAbortedError('cancelled');
      if (/Timeout|net::ERR/.test(e.message)) throw new TransientAdapterError(e.message);
      throw e;
    } finally {
      signal.removeEventListener('abort', onAbort);
      await browser.close().catch(() => {});
    }
  }
}