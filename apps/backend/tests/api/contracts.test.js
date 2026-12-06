import { describe, expect, it } from 'vitest';
import {
  AdapterType, RunStatus, Severity, buildCreateRunRequest, createJobPayload, createNormalizedFinding,
  defaultJobOptions, parseJobPayload, validateCreateRunRequest,
} from '@ao/shared';

describe('shared contracts', () => {
  it('constants are frozen', () => {
    expect(Object.isFrozen(RunStatus)).toBe(true);
    expect(() => { 'use strict'; RunStatus.NEW = 'x'; }).toThrow();
  });

  it('createJobPayload validates and round-trips through parseJobPayload', () => {
    const p = createJobPayload({ runId: 'r1', projectId: 'p1', targetUrl: 'https://example.com', adapterType: AdapterType.TRIVY });
    expect(p).toEqual({ runId: 'r1', projectId: 'p1', targetUrl: 'https://example.com', adapterType: 'TRIVY', config: {}, version: 1 });
    expect(parseJobPayload(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(() => createJobPayload({ runId: 'r1', projectId: 'p1', targetUrl: 'x', adapterType: 'NMAP' })).toThrow();
    expect(() => createJobPayload({ projectId: 'p1' })).toThrow(/runId/);
  });

  it('defaultJobOptions uses runId as jobId with 2s exponential backoff', () => {
    expect(defaultJobOptions('abc')).toMatchObject({ jobId: 'abc', attempts: 3, backoff: { type: 'exponential', delay: 2000 } });
  });

  it('createNormalizedFinding normalizes severity', () => {
    const f = createNormalizedFinding({ toolName: 'trivy', category: 'vulnerability', severity: 'high', title: 'CVE-1' });
    expect(f.severity).toBe(Severity.HIGH);
    expect(createNormalizedFinding({ toolName: 't', category: 'c', severity: 'weird', title: 'x' }).severity).toBe(Severity.INFO);
  });

  it('buildCreateRunRequest produces a valid body', () => {
    const body = buildCreateRunRequest({ projectId: 'a'.repeat(24), targetId: 'b'.repeat(24), adapterType: AdapterType.PLAYWRIGHT });
    expect(validateCreateRunRequest(body)).toEqual([]);
  });
});
