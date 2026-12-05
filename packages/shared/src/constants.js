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
