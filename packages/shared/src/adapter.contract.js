import { Severity } from './constants.js';

/**
 * Normalizes a tool-specific finding into the platform's unified finding schema.
 *
 * @param {Object} params
 * @param {string} params.toolName - Name of the tool that produced the finding (e.g., 'PLAYWRIGHT', 'TRIVY')
 * @param {string} params.category - Finding category (e.g., 'BROKEN_LINK', 'CONSOLE_ERROR', 'VULNERABILITY')
 * @param {string} [params.severity=Severity.INFO] - One of Severity enum values
 * @param {string} params.title - Short human-readable summary of the issue
 * @param {string|Object} [params.evidence=''] - Raw evidence, URL, CVE ID, or stack trace
 * @param {string} [params.remediation=''] - Actionable fix recommendation
 */
export function createNormalizedFinding({
  toolName,
  category,
  severity = Severity.INFO,
  title,
  evidence = '',
  remediation = '',
}) {
  return {
    toolName,
    category,
    severity,
    title,
    evidence,
    remediation,
  };
}
