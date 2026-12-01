export const Severity = Object.freeze({
  CRITICAL: 'CRITICAL', HIGH: 'HIGH', MEDIUM: 'MEDIUM', LOW: 'LOW', INFO: 'INFO',
});
export const AdapterType = Object.freeze({ PLAYWRIGHT: 'PLAYWRIGHT', TRIVY: 'TRIVY' });

export function createNormalizedFinding({ toolName, category, severity, title, evidence, remediation }) {
  return { toolName, category, severity, title, evidence, remediation };
}