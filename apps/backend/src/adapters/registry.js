import { AdapterType } from '../../../../packages/shared/src/constants.js';
import { PlaywrightAdapter } from './PlaywrightAdapter.js';
import { TrivyAdapter } from './TrivyAdapter.js';
import { PermanentAdapterError } from './errors.js';

export function getAdapter(type) {
  switch (type) {
    case AdapterType.PLAYWRIGHT: return new PlaywrightAdapter();
    case AdapterType.TRIVY: return new TrivyAdapter();
    default: throw new PermanentAdapterError(`Unknown adapter: ${type}`);
  }
}