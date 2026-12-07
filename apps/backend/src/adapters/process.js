import { spawn } from 'node:child_process';
import { PermanentAdapterError, TransientAdapterError, AdapterAbortedError } from './errors.js';

const MAX_OUTPUT = 20 * 1024 * 1024; // 20 MB per stream is plenty for JSON reports

/**
 * Run a CLI tool and collect its output. Never uses a shell, so arguments are
 * passed through verbatim. Resolves { code, stdout, stderr }; rejects with:
 *  - AdapterAbortedError when the run's signal fires (cancel / fencing loss)
 *  - PermanentAdapterError when the binary is not installed
 *  - TransientAdapterError on timeout or any other spawn failure
 */
export async function runProcess(cmd, args, { signal, timeoutMs = 120_000, cwd, env } = {}) {
  if (signal?.aborted) throw new AdapterAbortedError('cancelled');
  const timeout = AbortSignal.timeout(timeoutMs);
  const sig = signal ? AbortSignal.any([signal, timeout]) : timeout;

  const child = spawn(cmd, args, { signal: sig, cwd, env: env ? { ...process.env, ...env } : process.env });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => { if (stdout.length < MAX_OUTPUT) stdout += d; });
  child.stderr.on('data', (d) => { if (stderr.length < MAX_OUTPUT) stderr += d; });

  const code = await new Promise((resolve, reject) => {
    child.on('error', (e) => {
      if (signal?.aborted) return reject(new AdapterAbortedError('cancelled'));
      if (e.code === 'ENOENT') return reject(new PermanentAdapterError(`${cmd} not installed`));
      if (timeout.aborted) return reject(new TransientAdapterError(`${cmd} timed out after ${Math.round(timeoutMs / 1000)}s`));
      reject(new TransientAdapterError(`${cmd} failed: ${e.message}`));
    });
    child.on('close', resolve);
  });

  return { code, stdout, stderr };
}
