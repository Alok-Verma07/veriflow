import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeTrivy } from '../../src/adapters/normalizers/trivy.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

const countVulns = (raw) =>
  (raw.Results ?? []).reduce((n, r) => n + (r.Vulnerabilities?.length ?? 0), 0);

const VALID = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

describe('normalizeTrivy', () => {
  it('maps every vulnerability in the vulnerable fixture', () => {
    const raw = load('trivy-vulnerable.json');
    const findings = normalizeTrivy(raw);
    expect(findings.length).toBe(countVulns(raw));
    expect(findings.length).toBeGreaterThan(0);
  });

  it('produces valid findings', () => {
    for (const f of normalizeTrivy(load('trivy-vulnerable.json'))) {
      expect(f.toolName).toBe('trivy');
      expect(f.category).toBe('vulnerability');
      expect(VALID).toContain(f.severity);
      expect(f.title).toMatch(/^[A-Z]+-/);
      expect(f.remediation).toBeTruthy();
    }
  });

  it('handles a report with few findings', () => {
    const raw = load('trivy-few.json');
    expect(normalizeTrivy(raw).length).toBe(countVulns(raw));
  });

  it('returns [] when there are no vulnerabilities', () => {
    expect(normalizeTrivy(load('trivy-no-vulns.json'))).toEqual([]);
  });

  it('returns [] for empty or malformed input', () => {
    expect(normalizeTrivy({})).toEqual([]);
    expect(normalizeTrivy(null)).toEqual([]);
  });
});