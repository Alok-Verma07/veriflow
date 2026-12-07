import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AdapterLimits } from '../../../../packages/shared/src/constants.js';
import { normalizeK6 } from './normalizers/k6.js';
import { runProcess } from './process.js';
import { PermanentAdapterError, TransientAdapterError } from './errors.js';

/**
 * Small load test against the run's target URL. VUs and duration are capped
 * by AdapterLimits.K6 so a run can't be turned into a flood. The script is
 * fixed; the target URL is passed as an env var, never interpolated.
 */
const SCRIPT = `
import http from 'k6/http';
import { sleep } from 'k6';
export const options = {
  vus: Number(__ENV.K6_VUS),
  duration: __ENV.K6_DURATION,
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};
export default function () {
  http.get(__ENV.TARGET_URL, { tags: { name: 'target' } });
  sleep(1);
}
`;

const pick = (value, { min, max, default: def }) =>
  Number.isInteger(value) && value >= min && value <= max ? value : def;

export class K6Adapter {
  async execute({ targetUrl, config = {}, signal }) {
    if (!/^https?:\/\//.test(String(targetUrl ?? ''))) {
      throw new PermanentAdapterError('targetUrl must be an http(s) URL');
    }
    const lim = AdapterLimits.K6;
    const vus = pick(config.vus, lim.vus);
    const durationSeconds = pick(config.durationSeconds, lim.durationSeconds);
    const p95Ms = pick(config.p95Ms, lim.p95Ms);

    const workDir = await mkdtemp(path.join(tmpdir(), 'k6-'));
    try {
      const scriptPath = path.join(workDir, 'script.js');
      const summaryPath = path.join(workDir, 'summary.json');
      await writeFile(scriptPath, SCRIPT);

      const res = await runProcess('k6', ['run', '--quiet', '--no-color', '--summary-export', summaryPath, scriptPath], {
        signal,
        timeoutMs: (durationSeconds + 60) * 1000,
        env: {
          TARGET_URL: targetUrl,
          K6_VUS: String(vus),
          K6_DURATION: `${durationSeconds}s`,
          K6_NO_USAGE_REPORT: 'true',
        },
      });
      // 0 = ok, 99 = thresholds failed (we set none, but treat as a report).
      if (res.code !== 0 && res.code !== 99) {
        throw new TransientAdapterError(`k6 exit ${res.code}: ${res.stderr.slice(0, 500)}`);
      }
      let summary;
      try {
        summary = JSON.parse(await readFile(summaryPath, 'utf8'));
      } catch {
        throw new PermanentAdapterError('k6 did not produce a readable summary');
      }
      return normalizeK6(summary, { targetUrl, vus, durationSeconds, p95Ms });
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
