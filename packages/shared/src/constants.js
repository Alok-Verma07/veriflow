// FROZEN CONTRACT (Day 1). Changes need agreement from all four members.

export const RunStatus = Object.freeze({
  QUEUED: 'QUEUED',
  RUNNING: 'RUNNING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
});

/** Statuses a run can never leave. */
export const TERMINAL_STATUSES = Object.freeze([
  RunStatus.SUCCEEDED,
  RunStatus.FAILED,
  RunStatus.CANCELLED,
]);

export const AdapterType = Object.freeze({
  PLAYWRIGHT: 'PLAYWRIGHT',
  TRIVY: 'TRIVY',
  SEMGREP: 'SEMGREP',
  ZAP: 'ZAP',
  K6: 'K6',
});

/**
 * Per-adapter run config limits. Shared so the API rejects bad input before
 * it reaches the queue and the worker applies the same defaults.
 */
export const AdapterLimits = Object.freeze({
  SEMGREP: Object.freeze({ defaultRuleset: 'p/default', timeoutSeconds: 300 }),
  ZAP: Object.freeze({ spiderMinutes: { min: 1, max: 10, default: 2 } }),
  K6: Object.freeze({
    vus: { min: 1, max: 50, default: 5 },
    durationSeconds: { min: 5, max: 120, default: 30 },
    p95Ms: { min: 50, max: 60000, default: 1000 },
  }),
});

export const Severity = Object.freeze({
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
  INFO: 'INFO',
});

/** Highest first; handy for sorting and filtering findings. */
export const SEVERITY_ORDER = Object.freeze([
  Severity.CRITICAL,
  Severity.HIGH,
  Severity.MEDIUM,
  Severity.LOW,
  Severity.INFO,
]);

export const Role = Object.freeze({
  ADMIN: 'ADMIN',
  TESTER: 'TESTER',
});

export const ErrorCode = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  SSRF_BLOCKED: 'SSRF_BLOCKED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INVALID_STATE: 'INVALID_STATE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  // Worker / adapter side
  TRANSIENT_ERROR: 'TRANSIENT_ERROR',
  PERMANENT_ERROR: 'PERMANENT_ERROR',
  CANCELLED: 'CANCELLED',
});

export const QUEUE_NAME = 'test-runs';
