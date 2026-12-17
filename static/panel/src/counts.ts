// The hint under the shipment decision (D100). «0 with reviewed forest evidence» under *Evidence complete* reads as if
// evidence were missing when no plot was forest in 2020; a complete shipment with no evidenced plot has no forest plot
// (every forest plot needs evidence before the decision can be complete), so the panel says that instead.
import type { Decision } from '../../../engine/decision.js';

export type CountsKey = 'counts' | 'countsNoForest' | null;

export function countsKey(decision: Pick<Decision, 'outcome' | 'plots' | 'evidenced'>): CountsKey {
  if (decision.plots === 0) return null;
  return decision.outcome === 'complete' && decision.evidenced === 0 ? 'countsNoForest' : 'counts';
}
