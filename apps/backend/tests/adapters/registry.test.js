import { describe, it, expect } from 'vitest';
import { getAdapter } from '../../src/adapters/registry.js';
import { PlaywrightAdapter } from '../../src/adapters/PlaywrightAdapter.js';
import { TrivyAdapter } from '../../src/adapters/TrivyAdapter.js';
import { SemgrepAdapter } from '../../src/adapters/SemgrepAdapter.js';
import { ZapAdapter } from '../../src/adapters/ZapAdapter.js';
import { K6Adapter } from '../../src/adapters/K6Adapter.js';

describe('getAdapter', () => {
  it('returns the right adapter for each type', () => {
    expect(getAdapter('PLAYWRIGHT')).toBeInstanceOf(PlaywrightAdapter);
    expect(getAdapter('TRIVY')).toBeInstanceOf(TrivyAdapter);
    expect(getAdapter('SEMGREP')).toBeInstanceOf(SemgrepAdapter);
    expect(getAdapter('ZAP')).toBeInstanceOf(ZapAdapter);
    expect(getAdapter('K6')).toBeInstanceOf(K6Adapter);
  });

  it('throws a permanent error for an unknown type', () => {
    try {
      getAdapter('NOPE');
      throw new Error('should have thrown');
    } catch (e) {
      expect(e.isPermanent).toBe(true);
      expect(e.name).toBe('PermanentError');
    }
  });

  it('Trivy without scanTarget fails permanently', async () => {
    await expect(
      getAdapter('TRIVY').execute({ config: {}, signal: new AbortController().signal })
    ).rejects.toMatchObject({ isPermanent: true });
  });
});