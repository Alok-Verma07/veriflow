import { Severity } from '../../../../../packages/shared/src/constants.js';
import { createNormalizedFinding } from '../../../../../packages/shared/src/adapter.contract.js';

const SEV = { High: Severity.HIGH, Medium: Severity.MEDIUM, Low: Severity.LOW, Informational: Severity.INFO };
const MAX_URLS_IN_EVIDENCE = 5;

const clean = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * ZAP reports one alert per affected URL. Group them by rule so the run shows
 * one finding per issue, listing a few example URLs. False positives are dropped.
 */
export function normalizeZap(alerts) {
  const groups = new Map();
  for (const a of alerts) {
    if (a.confidence === 'False Positive') continue;
    const key = `${a.pluginId ?? ''}|${a.alert ?? a.name ?? ''}|${a.risk ?? ''}`;
    if (!groups.has(key)) groups.set(key, { alert: a, urls: new Set() });
    if (a.url) groups.get(key).urls.add(a.param ? `${a.url} (param: ${a.param})` : a.url);
  }

  return [...groups.values()].map(({ alert: a, urls }) => {
    const list = [...urls];
    const more = list.length > MAX_URLS_IN_EVIDENCE ? ` … and ${list.length - MAX_URLS_IN_EVIDENCE} more` : '';
    const evidence = [
      list.slice(0, MAX_URLS_IN_EVIDENCE).join('\n') + more,
      a.evidence ? `Evidence: ${String(a.evidence).slice(0, 300)}` : '',
      clean(a.description).slice(0, 500),
    ].filter(Boolean).join('\n');
    const cwe = a.cweid && a.cweid !== '-1' && a.cweid !== '0' ? ` (CWE-${a.cweid})` : '';
    return createNormalizedFinding({
      toolName: 'zap',
      category: 'web-alert',
      severity: SEV[a.risk] ?? Severity.INFO,
      title: `${a.alert ?? a.name ?? 'ZAP alert'}${cwe}`,
      evidence,
      remediation: clean(a.solution) || 'See the ZAP alert reference for remediation guidance.',
      ruleId: a.pluginId ? `zap-${a.pluginId}` : null,
    });
  });
}
