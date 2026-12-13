import { describe, expect, it } from 'vitest';
import rules from '../config/rules.json' with { type: 'json' };
import p0 from '../config/p0-screen.json' with { type: 'json' };
import { polygonAreaM2 } from '../engine/geo/sphere.js';
import { p0Screen, readQuery, syntheticPlot, unit, type P0ScreenConfig } from '../src/screening/p0-screen.js';
import { parseScreeningRules } from '../src/screening/rules.js';
import { fingerprint, type ScreenDeps } from '../src/screening/screen.js';
import { screeningArea } from '../src/screening/area.js';
import type { FetchLike } from '../src/screening/tile.js';
import { memoryScreeningCache } from '../src/storage/screening-cache.js';
import { encode } from 'fast-png';

const cfg = p0 as unknown as P0ScreenConfig;
const mpd = rules.geometry.metresPerDegree;
const point = { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty };
const screening = parseScreeningRules(rules.screening);

describe('p0-screen query', () => {
  it('defaults to plot 0, seed 0, no hold', () => {
    expect(readQuery(undefined, cfg)).toEqual({ index: 0, seed: 0, holdMs: 0 });
  });
  it('reads bounded integers', () => {
    expect(readQuery({ i: ['19'], seed: ['42'], hold: ['1000'] }, cfg)).toEqual({ index: 19, seed: 42, holdMs: 1000 });
  });
  it.each([
    [{ i: [String(cfg.centres.length)] }],
    [{ i: ['-1'] }],
    [{ i: ['1.5'] }],
    [{ seed: [String(cfg.maxSeed + 1)] }],
    [{ hold: [String(cfg.maxHoldMs + 1)] }],
    [{ hold: ['abc'] }],
  ])('refuses %j', (q) => {
    expect(readQuery(q, cfg)).toBeNull();
  });
});

describe('p0-screen synthetic plots', () => {
  it('config carries enough distinct centres for H4', () => {
    expect(cfg.centres.length).toBeGreaterThanOrEqual(20);
  });
  it('unit() is deterministic and within 0..1', () => {
    const a = unit(7, 3, 0);
    expect(unit(7, 3, 0)).toBe(a);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
  });
  it('each plot is the configured size (±1 %) and stays within the jitter box', () => {
    for (let i = 0; i < cfg.centres.length; i++) {
      const plot = syntheticPlot(cfg, { index: i, seed: 12345, holdMs: 0 }, mpd);
      const ring = plot.polygons[0]![0]!;
      const [c0, c1] = cfg.centres[i]!;
      expect(Math.abs(ring[0]![0] - c0)).toBeLessThanOrEqual(cfg.jitterDeg + 1e-6);
      expect(Math.abs(ring[0]![1] - c1)).toBeLessThanOrEqual(cfg.jitterDeg + 1e-6);
      expect(Math.abs(polygonAreaM2(plot.polygons[0]!) / 10_000 - cfg.plotHa) / cfg.plotHa).toBeLessThan(0.01);
    }
  });
  it('20 plots of one seed have 20 fingerprints; same seed repeats them, a new seed changes them', () => {
    const fps = (seed: number) =>
      cfg.centres.map((_, i) => fingerprint(screeningArea(syntheticPlot(cfg, { index: i, seed, holdMs: 0 }, mpd), point)!, screening));
    const a = fps(1);
    expect(new Set(a).size).toBe(cfg.centres.length);
    expect(fps(1)).toEqual(a);
    expect(fps(2).filter((f) => a.includes(f))).toEqual([]);
  });
});

describe('p0-screen run', () => {
  const png = (w: number, h: number) => encode({ width: w, height: h, channels: 4, data: new Uint8Array(w * h * 4) });
  const fakeFetch: FetchLike & { calls: number } = Object.assign(
    async (url: string) => {
      fakeFetch.calls++;
      const u = new URL(url);
      const body = png(Number(u.searchParams.get('WIDTH')), Number(u.searchParams.get('HEIGHT')));
      return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) };
    },
    { calls: 0 },
  ) as never;
  const deps = (cache = memoryScreeningCache()): ScreenDeps => ({
    rules: screening,
    point,
    metresPerDegree: mpd,
    notice: 'n',
    fetch: fakeFetch,
    cache,
  });

  it('screens once cold, then answers from the cache for the same seed', async () => {
    const d = deps();
    const q = { index: 4, seed: 99, holdMs: 0 };
    const cold = await p0Screen(cfg, q, d, async () => {});
    const warm = await p0Screen(cfg, q, d, async () => {});
    expect(cold).toMatchObject({ index: 4, seed: 99, cached: false, status: 'done', signal: 'none' });
    expect(warm).toMatchObject({ cached: true, fingerprint: cold.fingerprint });
    expect(fakeFetch.calls).toBe(1);
  });

  it('hold only waits, never fetches', async () => {
    const before = fakeFetch.calls;
    const waited: number[] = [];
    const r = await p0Screen(cfg, { index: 0, seed: 0, holdMs: 1500 }, deps(), async (ms) => void waited.push(ms));
    expect(waited).toEqual([1500]);
    expect(r).toMatchObject({ heldMs: 1500 });
    expect(fakeFetch.calls).toBe(before);
  });
});
