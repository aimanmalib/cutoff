// D100: the hint under *Evidence complete* must not say «0 with reviewed forest evidence» when no plot was forest.
import { describe, expect, it } from 'vitest';
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import { countsKey } from '../../static/panel/src/counts.js';

describe('panel counts hint', () => {
  it('complete with no evidenced plot = no forest plot, says so', () => {
    expect(countsKey({ outcome: 'complete', plots: 7, evidenced: 0 })).toBe('countsNoForest');
  });
  it('complete with evidenced forest plots keeps the evidence count', () => {
    expect(countsKey({ outcome: 'complete', plots: 2, evidenced: 1 })).toBe('counts');
  });
  it('review or blocked keeps the evidence count (a forest plot may still be unscreened or lack evidence)', () => {
    expect(countsKey({ outcome: 'review', plots: 2, evidenced: 0 })).toBe('counts');
    expect(countsKey({ outcome: 'blocked', plots: 6, evidenced: 0 })).toBe('counts');
  });
  it('no plots = no hint', () => {
    expect(countsKey({ outcome: 'blocked', plots: 0, evidenced: 0 })).toBeNull();
  });
  it('the no-forest line names the plot count only, in both languages', () => {
    for (const s of [en, ms]) {
      expect(s.panel.countsNoForest).toContain('{plots}');
      expect(s.panel.countsNoForest).not.toContain('{evidenced}');
    }
  });
});
