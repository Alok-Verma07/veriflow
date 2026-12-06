import { Severity } from '../../../../../packages/shared/src/constants.js';
import { createNormalizedFinding } from '../../../../../packages/shared/src/adapter.contract.js';

const SEV = {
  CRITICAL: Severity.CRITICAL, HIGH: Severity.HIGH, MEDIUM: Severity.MEDIUM,
  LOW: Severity.LOW, UNKNOWN: Severity.INFO,
};

export function normalizeTrivy(raw) {
  const out = [];
  for (const r of raw?.Results ?? []) {
    for (const v of r.Vulnerabilities ?? []) {
      out.push(createNormalizedFinding({
        toolName: 'trivy',
        category: 'vulnerability',
        severity: SEV[v.Severity] ?? Severity.INFO,
        title: `${v.VulnerabilityID}: ${v.Title ?? v.PkgName}`,
        evidence: `${v.PkgName}@${v.InstalledVersion}. ${v.Description ?? ''}`.trim(),
        remediation: v.FixedVersion
          ? `Upgrade ${v.PkgName} to ${v.FixedVersion}`
          : 'No fix available yet',
      }));
    }
  }
  return out;
}