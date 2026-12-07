// FROZEN CONTRACT (Day 1) — owners: Alok (worker) & Ayushman (adapters).
import { AdapterType, Severity } from './constants.js';

/**
 * @typedef {Object} AdapterContext
 * @property {string} runId
 * @property {string} targetUrl
 * @property {Object} config
 * @property {AbortSignal} signal  Abort = stop immediately and clean up
 */

/**
 * @typedef {Object} NormalizedFinding
 * @property {string} toolName      e.g. 'playwright', 'trivy', 'semgrep', 'zap', 'k6'
 * @property {string} category      e.g. 'http-error', 'js-error', 'broken-link', 'vulnerability', 'code-issue', 'web-alert', 'performance'
 * @property {'CRITICAL'|'HIGH'|'MEDIUM'|'LOW'|'INFO'} severity
 * @property {string} title
 * @property {string} evidence
 * @property {string} remediation
 * @property {string|null} ruleId   CVE id / rule id when available
 */

/**
 * Every adapter implements:
 *   { type: AdapterType, execute(ctx: AdapterContext): Promise<NormalizedFinding[]> }
 * Throw an Error with `transient = true` for retryable failures.
 */
export const ADAPTER_TYPES = Object.freeze(Object.values(AdapterType));

/** @returns {NormalizedFinding} */
export function createNormalizedFinding({ toolName, category, severity = Severity.INFO, title, evidence = '', remediation = '', ruleId = null }) {
  if (!toolName || !category || !title) {
    throw new TypeError('createNormalizedFinding: toolName, category and title are required');
  }
  const sev = String(severity).toUpperCase();
  return Object.freeze({
    toolName: String(toolName),
    category: String(category),
    severity: Object.values(Severity).includes(sev) ? sev : Severity.INFO,
    title: String(title),
    evidence: typeof evidence === 'string' ? evidence : JSON.stringify(evidence),
    remediation: String(remediation ?? ''),
    ruleId: ruleId == null ? null : String(ruleId),
  });
}

/** Error helpers so the worker can tell retryable failures from permanent ones. */
export function transientError(message, cause) {
  const err = new Error(message, { cause });
  err.transient = true;
  return err;
}

export function permanentError(message, cause) {
  const err = new Error(message, { cause });
  err.transient = false;
  return err;
}
