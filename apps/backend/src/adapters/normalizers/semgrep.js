import path from 'node:path';
import { Severity } from '../../../../../packages/shared/src/constants.js';
import { createNormalizedFinding } from '../../../../../packages/shared/src/adapter.contract.js';

// Semgrep severities: ERROR | WARNING | INFO (newer rules also use CRITICAL/HIGH/MEDIUM/LOW).
const SEV = {
  CRITICAL: Severity.CRITICAL,
  ERROR: Severity.HIGH,
  HIGH: Severity.HIGH,
  WARNING: Severity.MEDIUM,
  MEDIUM: Severity.MEDIUM,
  LOW: Severity.LOW,
  INFO: Severity.INFO,
};

const firstLine = (s) => String(s ?? '').split('\n')[0].trim();

export function normalizeSemgrep(raw, { rootDir } = {}) {
  const out = [];
  for (const r of raw?.results ?? []) {
    const extra = r.extra ?? {};
    const meta = extra.metadata ?? {};
    const file = rootDir && r.path?.startsWith(rootDir) ? path.relative(rootDir, r.path) : r.path;
    const ruleName = String(r.check_id ?? 'semgrep-rule').split('.').pop();
    const cwe = Array.isArray(meta.cwe) ? meta.cwe[0] : meta.cwe;
    const snippet = extra.lines && extra.lines !== 'requires login' ? `\n${String(extra.lines).slice(0, 500)}` : '';

    out.push(createNormalizedFinding({
      toolName: 'semgrep',
      category: 'code-issue',
      severity: SEV[String(extra.severity ?? '').toUpperCase()] ?? Severity.INFO,
      title: `${ruleName}: ${firstLine(extra.message) || 'Semgrep finding'}`.slice(0, 300),
      evidence: `${file}:${r.start?.line ?? '?'}${snippet}`,
      remediation: extra.fix
        ? `Suggested fix: ${extra.fix}`
        : [cwe, meta.references?.[0]].filter(Boolean).join(' · ') || 'Review the flagged code and apply the rule guidance.',
      ruleId: r.check_id ?? null,
    }));
  }
  return out;
}
