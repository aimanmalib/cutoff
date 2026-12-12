// Registry of the geometry checks, in the order they run and appear. One module per check.
import type { Check } from './common.js';
import { G1 } from './g01-format.js';
import { G2 } from './g02-range.js';
import { G3 } from './g03-precision.js';
import { G4 } from './g04-rings.js';
import { G5 } from './g05-point-area.js';
import { G6 } from './g06-point-allowed.js';
import { G7 } from './g07-country.js';
import { G8 } from './g08-one-country.js';
import { G9 } from './g09-duplicates.js';
import { G10 } from './g10-overlap.js';
import { G11 } from './g11-limits.js';
import { G12 } from './g12-dense.js';
import { G13 } from './g13-period.js';

export const CHECKS: readonly Check[] = [G1, G2, G3, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13];

/** Checks that only make sense once a plot's geometry is readable and in range (G1 and G2 passed). */
export const NEEDS_SOUND_GEOMETRY = new Set(['G3', 'G4', 'G5', 'G6', 'G7', 'G9', 'G10', 'G12']);
