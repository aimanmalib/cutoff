// The engine wired to the repository's own config and boundary data. The app backend and tests use this; the demo site
// may load the boundary file lazily and call createEngine() itself.
import rules from '../config/rules.json' with { type: 'json' };
import sources from '../config/sources.json' with { type: 'json' };
import borders from '../data/borders-ne50m.json' with { type: 'json' };
import { createEngine, type Engine } from './run.js';
import type { BorderData } from './borders.js';

let cached: Engine | undefined;

export function defaultEngine(): Engine {
  cached ??= createEngine({ rules: rules.geometry, sources, borders: borders as unknown as BorderData });
  return cached;
}
