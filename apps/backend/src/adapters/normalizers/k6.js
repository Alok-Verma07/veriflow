import { Severity } from '../../../../../packages/shared/src/constants.js';
import { createNormalizedFinding } from '../../../../../packages/shared/src/adapter.contract.js';

const ms = (n) => `${Math.round(Number(n) || 0)} ms`;
const pct = (n) => `${((Number(n) || 0) * 100).toFixed(2)}%`;

/**
 * Turns a k6 `--summary-export` JSON into findings:
 *  - always one INFO summary finding (so a clean run still shows its numbers)
 *  - a latency finding when p95 exceeds the budget (HIGH when over 2x budget)
 *  - an error-rate finding when more than 1% of requests failed (HIGH over 5%)
 *  - a finding when no request completed at all
 */
export function normalizeK6(summary, { targetUrl, vus, durationSeconds, p95Ms }) {
  const m = summary?.metrics ?? {};
  const dur = m.http_req_duration ?? {};
  const failedRate = m.http_req_failed?.value ?? m.http_req_failed?.rate ?? 0;
  const requests = m.http_reqs?.count ?? 0;
  const rps = m.http_reqs?.rate ?? 0;
  const p95 = dur['p(95)'] ?? 0;
  const make = (severity, title, evidence, remediation, ruleId) =>
    createNormalizedFinding({ toolName: 'k6', category: 'performance', severity, title, evidence, remediation, ruleId });

  const evidence = `${targetUrl} · ${vus} VUs for ${durationSeconds}s · ${requests} requests (${rps.toFixed(1)}/s) · `
    + `avg ${ms(dur.avg)}, p95 ${ms(p95)}, p99 ${ms(dur['p(99)'])}, max ${ms(dur.max)} · failed ${pct(failedRate)}`;

  const out = [make(Severity.INFO, 'Load test summary', evidence, 'No action needed; compare with previous runs to spot regressions.', 'k6-summary')];

  if (requests === 0) {
    out.push(make(Severity.HIGH, 'No requests completed during the load test', evidence,
      'Check that the target is reachable from the worker and responds to GET requests.', 'k6-no-requests'));
    return out;
  }
  if (p95 > p95Ms) {
    out.push(make(p95 > p95Ms * 2 ? Severity.HIGH : Severity.MEDIUM,
      `p95 response time ${ms(p95)} exceeds ${ms(p95Ms)} budget`, evidence,
      'Profile slow endpoints, add caching or a CDN, and review server capacity.', 'k6-p95-latency'));
  }
  if (failedRate > 0.01) {
    out.push(make(failedRate > 0.05 ? Severity.HIGH : Severity.MEDIUM,
      `${pct(failedRate)} of requests failed under load`, evidence,
      'Check server logs for errors and rate limiting at this concurrency.', 'k6-error-rate'));
  }
  return out;
}
