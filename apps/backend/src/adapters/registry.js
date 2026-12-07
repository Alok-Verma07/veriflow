import { AdapterType } from '../../../../packages/shared/src/constants.js';
import { PlaywrightAdapter } from './PlaywrightAdapter.js';
import { TrivyAdapter } from './TrivyAdapter.js';
import { SemgrepAdapter } from './SemgrepAdapter.js';
import { ZapAdapter } from './ZapAdapter.js';
import { K6Adapter } from './K6Adapter.js';
import { PermanentAdapterError } from './errors.js';

export function getAdapter(type) {
  switch (type) {
    case AdapterType.PLAYWRIGHT: return new PlaywrightAdapter();
    case AdapterType.TRIVY: return new TrivyAdapter();
    case AdapterType.SEMGREP: return new SemgrepAdapter();
    case AdapterType.ZAP: return new ZapAdapter();
    case AdapterType.K6: return new K6Adapter();
    default: throw new PermanentAdapterError(`Unknown adapter: ${type}`);
  }
}