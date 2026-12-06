import { spawn } from 'node:child_process';
import { normalizeTrivy } from './normalizers/trivy.js';
import { PermanentAdapterError, TransientAdapterError, AdapterAbortedError } from './errors.js';

export class TrivyAdapter {
  async execute({ config, signal }) {
    const scanTarget = config?.scanTarget;
    if (!scanTarget) throw new PermanentAdapterError('config.scanTarget is required');
    if (typeof scanTarget !== 'string' || scanTarget.startsWith('-')) {
      throw new PermanentAdapterError('config.scanTarget must be an image reference, not a CLI flag');
    }

    const sig = AbortSignal.any([signal, AbortSignal.timeout(120_000)]);
    const child = spawn('trivy', ['image', '--format', 'json', '--quiet', '--', scanTarget], { signal: sig });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));

    const code = await new Promise((resolve, reject) => {
      child.on('error', (e) => {
        if (signal.aborted) return reject(new AdapterAbortedError('cancelled'));
        if (e.code === 'ENOENT') return reject(new PermanentAdapterError('trivy not installed'));
        reject(new TransientAdapterError(e.message));
      });
      child.on('close', resolve);
    });

    if (code !== 0) throw new TransientAdapterError(`trivy exit ${code}: ${stderr.slice(0, 500)}`);
    let raw;
try {
  raw = JSON.parse(stdout);
} catch {
  throw new PermanentAdapterError('Trivy returned invalid JSON');
}
return normalizeTrivy(raw);
  }
}