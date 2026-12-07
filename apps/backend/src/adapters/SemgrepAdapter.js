import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AdapterLimits } from '../../../../packages/shared/src/constants.js';
import { normalizeSemgrep } from './normalizers/semgrep.js';
import { runProcess } from './process.js';
import { PermanentAdapterError, TransientAdapterError } from './errors.js';

/**
 * Static code analysis (SAST). Shallow-clones config.repoUrl into a temp dir
 * and runs `semgrep scan` with a registry ruleset (default p/default).
 * The API has already SSRF-checked repoUrl.
 */
export class SemgrepAdapter {
  async execute({ config = {}, signal }) {
    const { repoUrl, ref } = config;
    const ruleset = config.ruleset ?? AdapterLimits.SEMGREP.defaultRuleset;
    if (typeof repoUrl !== 'string' || !repoUrl.startsWith('https://')) {
      throw new PermanentAdapterError('config.repoUrl must be an https git repository URL');
    }
    if (ref !== undefined && (typeof ref !== 'string' || ref.startsWith('-'))) {
      throw new PermanentAdapterError('config.ref must be a branch or tag name');
    }

    const workDir = await mkdtemp(path.join(tmpdir(), 'semgrep-'));
    const repoDir = path.join(workDir, 'repo');
    try {
      const cloneArgs = ['clone', '--depth', '1', '--single-branch', '--no-tags'];
      if (ref) cloneArgs.push('--branch', ref);
      cloneArgs.push('--', repoUrl, repoDir);
      const clone = await runProcess('git', cloneArgs, {
        signal,
        timeoutMs: 120_000,
        // Never prompt for credentials; private repos fail fast instead of hanging.
        env: { GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'echo' },
      });
      if (clone.code !== 0) {
        const msg = clone.stderr.slice(0, 500);
        if (/not found|could not read|Authentication failed|Remote branch .* not found/i.test(msg)) {
          throw new PermanentAdapterError(`git clone failed: ${msg}`);
        }
        throw new TransientAdapterError(`git clone failed: ${msg}`);
      }

      const scan = await runProcess(
        'semgrep',
        ['scan', '--config', ruleset, '--json', '--quiet', '--metrics=off', '--disable-version-check', repoDir],
        { signal, timeoutMs: AdapterLimits.SEMGREP.timeoutSeconds * 1000, env: { SEMGREP_SEND_METRICS: 'off' } },
      );
      // Semgrep exits 0 (no findings) or 1 (findings); anything else is an error.
      if (scan.code !== 0 && scan.code !== 1) {
        // With --json, Semgrep reports its own errors in stdout rather than stderr.
        let detail = scan.stderr.trim();
        try { detail = JSON.parse(scan.stdout).errors?.map((e) => e.message).join('; ') || detail; } catch { /* keep stderr */ }
        throw new TransientAdapterError(`semgrep exit ${scan.code}: ${detail.slice(0, 500) || 'no details (check the ruleset name and that the worker can reach semgrep.dev)'}`);
      }
      let raw;
      try {
        raw = JSON.parse(scan.stdout);
      } catch {
        throw new PermanentAdapterError('Semgrep returned invalid JSON');
      }
      return normalizeSemgrep(raw, { rootDir: repoDir });
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
