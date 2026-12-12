import { describe, expect, it } from 'vitest';
import { ringIsClosed, type Ring } from '../engine/index.js';

describe('ringIsClosed', () => {
  it('accepts a closed square', () => {
    const ring: Ring = [[101.5, 3.1], [101.51, 3.1], [101.51, 3.11], [101.5, 3.1]];
    expect(ringIsClosed(ring)).toBe(true);
  });

  it('rejects a ring whose last position differs from the first', () => {
    const ring: Ring = [[101.5, 3.1], [101.51, 3.1], [101.51, 3.11], [101.5, 3.11]];
    expect(ringIsClosed(ring)).toBe(false);
  });

  it('rejects a ring with fewer than four positions', () => {
    expect(ringIsClosed([[0, 0], [1, 0], [0, 0]])).toBe(false);
  });

  it('ignores altitude when comparing the closing position', () => {
    const ring: Ring = [[10, 5, 30], [11, 5], [11, 6], [10, 5, 31]];
    expect(ringIsClosed(ring)).toBe(true);
  });
});
