import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeSemgrep } from '../../src/adapters/normalizers/semgrep.js';
import { SemgrepAdapter } from '../../src/adapters/SemgrepAdapter.js';

const raw = JSON.parse(readFileSync(new URL('./fixtures/semgrep-results.json', import.meta.url), 'utf8'));
const signal = () => new AbortController().signal;

describe('normalizeSemgrep', () => {
  it('maps every result to a finding with mapped severity', () => {
    const findings = normalizeSemgrep(raw, { rootDir: '/tmp/semgrep-abc/repo' });
    expect(findings).toHaveLength(raw.results.length);
    expect(findings.map((f) => f.severity)).toEqual(['HIGH', 'MEDIUM', 'INFO']);
    for (const f of findings) {
      expect(f.toolName).toBe('semgrep');
      expect(f.category).toBe('code-issue');
      expect(f.ruleId).toMatch(/^(javascript|python)\./);
      expect(f.remediation).toBeTruthy();
    }
  });

  it('shows repo-relative file paths and hides the "requires login" placeholder', () => {
    const [first] = normalizeSemgrep(raw, { rootDir: '/tmp/semgrep-abc/repo' });
    expect(first.evidence).toBe('src/app.js:5');
    expect(first.title).toMatch(/^detect-child-process: Detected calls to child_process/);
    expect(first.remediation).toMatch(/CWE-78/);
  });

  it('uses the autofix as remediation when the rule has one', () => {
    const md5 = normalizeSemgrep(raw).find((f) => f.ruleId.includes('md5'));
    expect(md5.remediation).toMatch(/^Suggested fix: hashlib\.sha256/);
  });

  it('returns no findings for an empty report', () => {
    expect(normalizeSemgrep({ results: [] })).toEqual([]);
    expect(normalizeSemgrep(undefined)).toEqual([]);
  });
});

describe('SemgrepAdapter config errors', () => {
  it('fails permanently without an https repoUrl', async () => {
    for (const config of [{}, { repoUrl: 'git@github.com:a/b.git' }, { repoUrl: 'file:///etc' }, { repoUrl: '--upload-pack=x' }]) {
      await expect(new SemgrepAdapter().execute({ config, signal: signal() })).rejects.toMatchObject({ isPermanent: true });
    }
  });

  it('rejects a ref that looks like a CLI flag', async () => {
    await expect(new SemgrepAdapter().execute({ config: { repoUrl: 'https://github.com/a/b', ref: '--upload-pack=x' }, signal: signal() }))
      .rejects.toMatchObject({ isPermanent: true });
  });
});
