import { describe, expect, it } from 'vitest';
import {
  AdapterType, RunStatus, Severity, buildCreateRunRequest, createJobPayload, createNormalizedFinding,
  defaultJobOptions, parseJobPayload, validateAdapterConfig, validateCreateRunRequest,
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

  it('accepts every adapter type, including Semgrep, ZAP and k6', () => {
    expect(Object.values(AdapterType)).toEqual(['PLAYWRIGHT', 'TRIVY', 'SEMGREP', 'ZAP', 'K6']);
    const base = { projectId: 'a'.repeat(24), targetId: 'b'.repeat(24) };
    expect(validateCreateRunRequest(buildCreateRunRequest({ ...base, adapterType: AdapterType.ZAP }))).toEqual([]);
    expect(validateCreateRunRequest(buildCreateRunRequest({ ...base, adapterType: AdapterType.K6, config: { vus: 10 } }))).toEqual([]);
    expect(validateCreateRunRequest(buildCreateRunRequest({
      ...base, adapterType: AdapterType.SEMGREP, config: { repoUrl: 'https://github.com/OWASP/NodeGoat' },
    }))).toEqual([]);
  });

  it('validateAdapterConfig checks Semgrep options', () => {
    const fields = (config) => validateAdapterConfig('SEMGREP', config).map((e) => e.field);
    expect(fields({})).toEqual(['config.repoUrl']);
    expect(fields({ repoUrl: 'http://github.com/a/b' })).toEqual(['config.repoUrl']);
    expect(fields({ repoUrl: 'https://github.com/a/b', ruleset: 'p/owasp-top-ten', ref: 'main' })).toEqual([]);
    expect(fields({ repoUrl: 'https://github.com/a/b', ruleset: '/etc/rules.yml' })).toEqual(['config.ruleset']);
    expect(fields({ repoUrl: 'https://github.com/a/b', ref: '--upload-pack=x' })).toEqual(['config.ref']);
  });

  it('validateAdapterConfig enforces ZAP and k6 limits', () => {
    expect(validateAdapterConfig('ZAP', { spiderMinutes: 5 })).toEqual([]);
    expect(validateAdapterConfig('ZAP', { spiderMinutes: 60 })[0].field).toBe('config.spiderMinutes');
    expect(validateAdapterConfig('K6', { vus: 50, durationSeconds: 120, p95Ms: 500 })).toEqual([]);
    expect(validateAdapterConfig('K6', { vus: 1000, durationSeconds: 3600, p95Ms: 1.5 }).map((e) => e.field))
      .toEqual(['config.vus', 'config.durationSeconds', 'config.p95Ms']);
    expect(validateAdapterConfig('PLAYWRIGHT', { anything: true })).toEqual([]);
  });
});
