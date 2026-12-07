// FROZEN CONTRACT (Day 1) — owners: Parth (frontend) & Shrish (API).
// Plain JS shapes (JSDoc) plus small validators/builders used on both sides.
import { AdapterLimits, AdapterType, ErrorCode, Role, RunStatus } from './constants.js';

/**
 * @typedef {Object} ApiError
 * @property {{ code: string, message: string, details?: any }} error
 */

/**
 * @typedef {Object} UserDTO
 * @property {string} id
 * @property {string} email
 * @property {'ADMIN'|'TESTER'} role
 */

/**
 * @typedef {Object} AuthResponse  POST /api/auth/login, POST /api/auth/register
 * @property {string} token   JWT, send as `Authorization: Bearer <token>`
 * @property {UserDTO} user
 */

/**
 * @typedef {Object} TargetDTO
 * @property {string} id
 * @property {string} projectId
 * @property {string} url
 * @property {string} [label]
 * @property {string} createdAt
 */

/**
 * @typedef {Object} ProjectDTO
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {TargetDTO[]} [targets]
 * @property {string} createdAt
 */

/**
 * @typedef {Object} FindingDTO  (same shape as adapter.contract.js NormalizedFinding)
 * @property {string} toolName
 * @property {string} category
 * @property {'CRITICAL'|'HIGH'|'MEDIUM'|'LOW'|'INFO'} severity
 * @property {string} title
 * @property {string} [evidence]
 * @property {string} [remediation]
 * @property {string} [ruleId]
 */

/**
 * @typedef {Object} RunDTO  GET /api/runs/:id
 * @property {string} id
 * @property {string} projectId
 * @property {string} targetId
 * @property {string} targetUrl
 * @property {'PLAYWRIGHT'|'TRIVY'|'SEMGREP'|'ZAP'|'K6'} adapterType
 * @property {Object} config
 * @property {'QUEUED'|'RUNNING'|'SUCCEEDED'|'FAILED'|'CANCELLED'} status
 * @property {boolean} cancelRequested
 * @property {number} attemptCount
 * @property {FindingDTO[]} findings
 * @property {{ code: string, message: string } | null} error
 * @property {string} createdAt
 * @property {string|null} startedAt
 * @property {string|null} finishedAt
 */

/** Wire-format error body used by every non-2xx API response. */
export function createApiError(code, message, details) {
  const body = { error: { code, message } };
  if (details !== undefined) body.error.details = details;
  return body;
}

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Each validator returns an array of { field, message }; empty = valid. */

export function validateLoginRequest(body = {}) {
  const errors = [];
  if (!isNonEmptyString(body.email) || !EMAIL_RE.test(body.email)) errors.push({ field: 'email', message: 'A valid email is required' });
  if (!isNonEmptyString(body.password)) errors.push({ field: 'password', message: 'Password is required' });
  return errors;
}

export function validateRegisterRequest(body = {}) {
  const errors = validateLoginRequest(body);
  if (isNonEmptyString(body.password) && body.password.length < 8) errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  if (body.role !== undefined && !Object.values(Role).includes(body.role)) errors.push({ field: 'role', message: `role must be one of ${Object.values(Role).join(', ')}` });
  return errors;
}

export function validateCreateProjectRequest(body = {}) {
  const errors = [];
  if (!isNonEmptyString(body.name) || body.name.length > 120) errors.push({ field: 'name', message: 'name is required (max 120 characters)' });
  if (body.description !== undefined && typeof body.description !== 'string') errors.push({ field: 'description', message: 'description must be a string' });
  return errors;
}

export function validateAddTargetRequest(body = {}) {
  const errors = [];
  if (!isNonEmptyString(body.url)) errors.push({ field: 'url', message: 'url is required' });
  if (body.label !== undefined && typeof body.label !== 'string') errors.push({ field: 'label', message: 'label must be a string' });
  return errors;
}

const SEMGREP_RULESET_RE = /^p\/[a-z0-9][a-z0-9-]{0,63}$/;
const GIT_REF_RE = /^[A-Za-z0-9._\/-]{1,200}$/;

const isIntInRange = (v, { min, max }) => Number.isInteger(v) && v >= min && v <= max;

/**
 * Tool-specific config checks. Returns [{ field, message }]; empty = valid.
 *
 * SEMGREP: { repoUrl: 'https://…' (required), ruleset?: 'p/<name>', ref?: branch/tag }
 * ZAP:     { spiderMinutes?: 1-10 }
 * K6:      { vus?: 1-50, durationSeconds?: 5-120, p95Ms?: 50-60000 }
 * PLAYWRIGHT / TRIVY: unchanged (Trivy's scanTarget is checked by the worker).
 */
export function validateAdapterConfig(adapterType, config = {}) {
  const errors = [];
  const err = (field, message) => errors.push({ field: `config.${field}`, message });

  if (adapterType === AdapterType.SEMGREP) {
    let url = null;
    try { url = new URL(String(config.repoUrl ?? '')); } catch { /* handled below */ }
    if (!url || url.protocol !== 'https:') err('repoUrl', 'repoUrl must be an https git repository URL');
    if (config.ruleset !== undefined && !SEMGREP_RULESET_RE.test(String(config.ruleset))) {
      err('ruleset', 'ruleset must be a Semgrep registry pack such as p/default or p/owasp-top-ten');
    }
    if (config.ref !== undefined && (!GIT_REF_RE.test(String(config.ref)) || String(config.ref).startsWith('-'))) {
      err('ref', 'ref must be a branch or tag name');
    }
  }

  if (adapterType === AdapterType.ZAP) {
    const lim = AdapterLimits.ZAP.spiderMinutes;
    if (config.spiderMinutes !== undefined && !isIntInRange(config.spiderMinutes, lim)) {
      err('spiderMinutes', `spiderMinutes must be an integer from ${lim.min} to ${lim.max}`);
    }
  }

  if (adapterType === AdapterType.K6) {
    for (const key of ['vus', 'durationSeconds', 'p95Ms']) {
      const lim = AdapterLimits.K6[key];
      if (config[key] !== undefined && !isIntInRange(config[key], lim)) {
        err(key, `${key} must be an integer from ${lim.min} to ${lim.max}`);
      }
    }
  }

  return errors;
}

/**
 * POST /api/runs body:
 * { projectId, targetId, adapterType, config?, idempotencyKey }
 */
export function validateCreateRunRequest(body = {}) {
  const errors = [];
  if (!isNonEmptyString(body.projectId)) errors.push({ field: 'projectId', message: 'projectId is required' });
  if (!isNonEmptyString(body.targetId)) errors.push({ field: 'targetId', message: 'targetId is required' });
  if (!Object.values(AdapterType).includes(body.adapterType)) errors.push({ field: 'adapterType', message: `adapterType must be one of ${Object.values(AdapterType).join(', ')}` });
  const configIsObject = body.config !== undefined && typeof body.config === 'object' && body.config !== null && !Array.isArray(body.config);
  if (body.config !== undefined && !configIsObject) errors.push({ field: 'config', message: 'config must be an object' });
  else errors.push(...validateAdapterConfig(body.adapterType, body.config ?? {}));
  if (!isNonEmptyString(body.idempotencyKey) || !UUID_RE.test(body.idempotencyKey)) errors.push({ field: 'idempotencyKey', message: 'idempotencyKey must be a UUID' });
  return errors;
}

/** Frontend helper: builds a valid create-run body with a fresh idempotency key. */
export function buildCreateRunRequest({ projectId, targetId, adapterType, config = {}, idempotencyKey }) {
  return {
    projectId,
    targetId,
    adapterType,
    config,
    idempotencyKey: idempotencyKey ?? globalThis.crypto.randomUUID(),
  };
}

/** Statuses during which the dashboard should keep polling GET /api/runs/:id. */
export const POLLING_STATUSES = Object.freeze([RunStatus.QUEUED, RunStatus.RUNNING]);
export const POLL_INTERVAL_MS = 2000;

export { ErrorCode };
