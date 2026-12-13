import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { decode, encode } from 'fast-png';
import rules from '../config/rules.json' with { type: 'json' };
import sources from '../config/sources.json' with { type: 'json' };
import { inPolygon, parseGeoJson, type Plot, type PolygonRings } from '../engine/index.js';
import { areaBox, radiusForHa, screeningArea } from '../src/screening/area.js';
import { planTile } from '../src/screening/grid.js';
import { countArea } from '../src/screening/mask.js';
import { parseScreeningRules } from '../src/screening/rules.js';
import { fingerprint, screenPlot, signalFor, type ScreenDeps } from '../src/screening/screen.js';
import type { FetchLike } from '../src/screening/tile.js';
import { memoryScreeningCache } from '../src/storage/screening-cache.js';

const cfg = parseScreeningRules(rules.screening);
const mpd = rules.geometry.metresPerDegree;
const point = { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty };
const forest = cfg.forestRgba;

function plotOf(geometry: object, properties: object = {}): Plot {
  const parsed = parseGeoJson(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties, geometry }] }));
  if (!parsed.ok) throw new Error('fixture plot did not parse');
  return parsed.plots[0]!;
}

const square = (lon: number, lat: number, side: number) => [
  [lon, lat],
  [lon + side, lat],
  [lon + side, lat + side],
  [lon, lat + side],
  [lon, lat],
];

/** w×h image; paint(col,row) true = forest pixel. */
const image = (w: number, h: number, paint: (c: number, r: number) => boolean) => {
  const data = new Uint8Array(w * h * 4);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (paint(c, r)) data.set(forest, (r * w + c) * 4);
  return { width: w, height: h, channels: 4, data };
};

/** Fake WMS: answers with a PNG of the requested size, forest on the west half. Counts calls. */
function westHalfWms() {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    const q = new URL(url).searchParams;
    const w = Number(q.get('WIDTH'));
    const h = Number(q.get('HEIGHT'));
    const img = image(w, h, (c) => c < w / 2);
    return { status: 200, arrayBuffer: async () => encode({ ...img, depth: 8 }).slice().buffer };
  };
  return { fetch, calls };
}

const deps = (fetch: FetchLike, extra: Partial<ScreenDeps> = {}): ScreenDeps => ({
  rules: cfg,
  point,
  metresPerDegree: mpd,
  notice: sources.screening.notice,
  fetch,
  ...extra,
});

describe('parseScreeningRules', () => {
  it('reads the shipped config with every outcome known and unavailable not blocking', () => {
    expect(cfg.outcomes.unavailable).not.toBe('blocked');
    expect(cfg.gridDeg).toBeGreaterThan(0);
  });
  it('rejects a bad colour, an unknown outcome and a blocking unavailable outcome', () => {
    expect(() => parseScreeningRules({ ...rules.screening, forestRgba: [1, 2, 3] })).toThrow(/forestRgba/);
    expect(() => parseScreeningRules({ ...rules.screening, outcomes: { ...rules.screening.outcomes, edge: 'maybe' } })).toThrow(/edge/);
    expect(() => parseScreeningRules({ ...rules.screening, outcomes: { ...rules.screening.outcomes, unavailable: 'blocked' } })).toThrow(
      /must not block/,
    );
    expect(() => parseScreeningRules({ ...rules.screening, timeoutMs: 0 })).toThrow(/timeoutMs/);
  });
});

describe('planTile', () => {
  it('pads the box, rounds it outward to the grid and sizes pixels near the target', () => {
    const p = planTile({ minLat: 5.5012, minLon: -7.2987, maxLat: 5.5031, maxLon: -7.2961 }, cfg, mpd);
    for (const v of Object.values(p.bbox)) expect(Math.abs(v / cfg.gridDeg - Math.round(v / cfg.gridDeg))).toBeLessThan(1e-6);
    expect(p.bbox.minLat).toBeLessThanOrEqual(5.5012 - cfg.padM / mpd);
    expect(p.bbox.maxLon).toBeGreaterThanOrEqual(-7.2961);
    expect(p.metresPerPixel).toBeLessThanOrEqual(cfg.targetPixelM + 1e-9);
    expect(p.metresPerPixel).toBeGreaterThan(cfg.targetPixelM * 0.9);
  });
  it('keeps an already-aligned value on the grid (no 5.499999 drift)', () => {
    const p = planTile({ minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 }, { ...cfg, padM: 0 }, mpd);
    expect(p.bbox).toEqual({ minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 });
  });
  it('caps each side at maxImagePx and reports the coarser effective resolution', () => {
    const p = planTile({ minLat: 0, minLon: 0, maxLat: 0.5, maxLon: 0.5 }, cfg, mpd);
    expect(p.width).toBe(cfg.maxImagePx);
    expect(p.height).toBe(cfg.maxImagePx);
    expect(p.metresPerPixel).toBeGreaterThan(50);
  });
});

describe('screeningArea', () => {
  it('uses the plot polygons, holes included', () => {
    const plot = plotOf({ type: 'Polygon', coordinates: [square(0, 0, 1), square(0.25, 0.25, 0.5)] });
    const a = screeningArea(plot, point)!;
    expect(a.polygons[0]).toHaveLength(2);
    expect(a.assumedHa).toBeNull();
  });
  it('gives a point without Area the default circle, labelled as assumed', () => {
    const a = screeningArea(plotOf({ type: 'Point', coordinates: [10, 5] }), point)!;
    expect(a.assumedHa).toBe(point.defaultHa);
    expect(a.circles[0]!.radiusM).toBeCloseTo(radiusForHa(point.defaultHa), 6);
    expect(radiusForHa(4)).toBeCloseTo(112.84, 1);
  });
  it('uses a stated numeric Area, and one circle per MultiPoint member', () => {
    const a = screeningArea(plotOf({ type: 'MultiPoint', coordinates: [[10, 5], [10.01, 5]] }, { Area: 1 }), point)!;
    expect(a.assumedHa).toBeNull();
    expect(a.circles).toHaveLength(2);
    expect(a.circles[1]!.radiusM).toBeCloseTo(radiusForHa(1), 6);
  });
  it('returns null for geometry that cannot be screened', () => {
    expect(screeningArea(plotOf({ type: 'LineString', coordinates: [[0, 0], [1, 1]] }), point)).toBeNull();
  });
});

describe('countArea', () => {
  const plan10 = { bbox: { minLat: 0, minLon: 0, maxLat: 10, maxLon: 10 }, width: 10, height: 10, metresPerPixel: 1 };

  it('counts pixel centres inside, treating a hole as outside', () => {
    const area = { polygons: [[square(1, 1, 8), square(3, 3, 4)]] as unknown as PolygonRings[], circles: [], assumedHa: null };
    const inHole = (c: number, r: number) => c >= 3 && c < 7 && r >= 3 && r < 7;
    expect(countArea(image(10, 10, inHole), plan10, area, forest, mpd)).toEqual({ pixelsInside: 64 - 16, forestPixels: 0, centrePixel: false });
    expect(countArea(image(10, 10, () => true), plan10, area, forest, mpd).forestPixels).toBe(48);
  });

  it('agrees pixel for pixel with the engine point-in-polygon test on the recorded JRC tile', async () => {
    const img = decode(await readFile(new URL('./fixtures/jrc-gfc2020v4-tai-1024.png', import.meta.url)));
    const plan = { bbox: { minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 }, width: 1024, height: 1024, metresPerPixel: 10.8 };
    const poly = [
      [[-7.29, 5.51], [-7.25, 5.515], [-7.265, 5.55], [-7.29, 5.51]],
      [[-7.275, 5.52], [-7.265, 5.52], [-7.27, 5.53], [-7.275, 5.52]],
    ] as unknown as PolygonRings;
    const got = countArea(img, plan, { polygons: [poly], circles: [], assumedHa: null }, forest, mpd);
    let inside = 0;
    let forestIn = 0;
    const d = 0.1 / 1024;
    // Only the rows and columns under the triangle's box (5.51–5.55 N, 7.29–7.25 W) can be inside.
    for (let r = Math.floor((5.6 - 5.55) / d) - 1; r <= Math.ceil((5.6 - 5.51) / d); r++) {
      for (let c = Math.floor(0.01 / d) - 1; c <= Math.ceil(0.05 / d); c++) {
        if (!inPolygon([-7.3 + (c + 0.5) * d, 5.6 - (r + 0.5) * d], poly)) continue;
        inside++;
        const i = (r * 1024 + c) * img.channels;
        if (img.data[i] === forest[0] && img.data[i + 1] === forest[1] && img.data[i + 2] === forest[2] && img.data[i + 3] === 255) forestIn++;
      }
    }
    expect(got).toEqual({ pixelsInside: inside, forestPixels: forestIn, centrePixel: false });
    expect(inside).toBeGreaterThan(20_000);
  }, 30_000);

  it('covers the whole recorded tile with the forest count measured from the Forge runtime', async () => {
    const img = decode(await readFile(new URL('./fixtures/jrc-gfc2020v4-tai-1024.png', import.meta.url)));
    const plan = { bbox: { minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 }, width: 1024, height: 1024, metresPerPixel: 10.8 };
    const whole = [square(-7.3, 5.5, 0.1)] as unknown as PolygonRings;
    expect(countArea(img, plan, { polygons: [whole], circles: [], assumedHa: null }, forest, mpd)).toEqual({
      pixelsInside: 1_048_576,
      forestPixels: 398_677,
      centrePixel: false,
    });
  });

  it('fills a 4 ha circle with about 400 pixels of 10 m', () => {
    const area = screeningArea(plotOf({ type: 'Point', coordinates: [20, 0] }), point)!;
    const plan = planTile(areaBox(area, mpd), cfg, mpd);
    const { pixelsInside } = countArea(image(plan.width, plan.height, () => false), plan, area, forest, mpd);
    const expected = 40_000 / plan.metresPerPixel ** 2;
    expect(Math.abs(pixelsInside - expected) / expected).toBeLessThan(0.05);
  });

  it('falls back to the pixel under the plot when no pixel centre falls inside', () => {
    const tiny = [square(4.4, 4.4, 0.05)] as unknown as PolygonRings;
    const r = countArea(image(10, 10, (c, row) => c === 4 && row === 5), plan10, { polygons: [tiny], circles: [], assumedHa: null }, forest, mpd);
    expect(r).toEqual({ pixelsInside: 1, forestPixels: 1, centrePixel: true });
  });
});

describe('signalFor', () => {
  it('splits none / edge / forest at the configured share', () => {
    expect(signalFor(0, 1000, 1)).toBe('none');
    expect(signalFor(5, 1000, 1)).toBe('edge');
    expect(signalFor(10, 1000, 1)).toBe('forest');
    expect(signalFor(10, 1000, 2)).toBe('edge');
  });
});

describe('screenPlot', () => {
  // ~5 ha square around 5.55 N, 7.25 W.
  const plot = plotOf({ type: 'Polygon', coordinates: [square(-7.251, 5.549, 0.002)] });

  it('records layer, time, box, size, pixel counts and sha256, and maps the signal through config', async () => {
    const wms = westHalfWms();
    const r = (await screenPlot(plot, deps(wms.fetch, { now: () => Date.UTC(2026, 11, 13) })))!;
    expect(r).toMatchObject({ status: 'done', layer: cfg.layer, at: '2026-12-13T00:00:00.000Z', attempts: 1, cached: false });
    expect(r.notice).toBe(sources.screening.notice);
    expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(r.pixelsInside).toBeGreaterThan(0);
    expect(r.forestShare).toBeCloseTo(r.forestPixels / r.pixelsInside, 12);
    expect(r.signal).toBe('forest');
    expect(r.outcome).toBe(cfg.outcomes.forest);
    const url = new URL(wms.calls[0]!);
    expect(url.searchParams.get('BBOX')).toBe([r.bbox.minLat, r.bbox.minLon, r.bbox.maxLat, r.bbox.maxLon].join(','));
  });

  it('answers a repeat of the same geometry from the cache without calling the map', async () => {
    const wms = westHalfWms();
    const cache = memoryScreeningCache();
    const first = await screenPlot(plot, deps(wms.fetch, { cache }));
    const again = await screenPlot(plotOf({ type: 'Polygon', coordinates: [square(-7.251, 5.549, 0.002)] }), deps(wms.fetch, { cache }));
    expect(wms.calls).toHaveLength(1);
    expect(again).toEqual({ ...first, cached: true });
  });

  it('gives a different fingerprint for a different layer or shape', () => {
    const a = screeningArea(plot, point)!;
    const b = screeningArea(plotOf({ type: 'Polygon', coordinates: [square(-7.251, 5.549, 0.003)] }), point)!;
    expect(fingerprint(a, cfg)).not.toBe(fingerprint(b, cfg));
    expect(fingerprint(a, cfg)).not.toBe(fingerprint(a, { ...cfg, layer: 'gfc2020_v3' }));
  });

  it('labels a point screened with the assumed buffer', async () => {
    const r = (await screenPlot(plotOf({ type: 'Point', coordinates: [-7.25, 5.55] }), deps(westHalfWms().fetch)))!;
    expect(r.assumedHa).toBe(point.defaultHa);
    expect(r.status).toBe('done');
  });

  it('retries once after a failure and then succeeds', async () => {
    const wms = westHalfWms();
    let n = 0;
    const flaky: FetchLike = async (url, init) => (n++ === 0 ? { status: 500, arrayBuffer: async () => new ArrayBuffer(0) } : wms.fetch(url, init));
    const r = (await screenPlot(plot, deps(flaky)))!;
    expect(r).toMatchObject({ status: 'done', attempts: 2 });
  });

  it('reports «unavailable» after every attempt fails, never blocked, and does not cache it', async () => {
    const cache = memoryScreeningCache();
    let n = 0;
    const down: FetchLike = async () => {
      n++;
      throw new Error('ECONNRESET');
    };
    const r = (await screenPlot(plot, deps(down, { cache })))!;
    expect(n).toBe(cfg.attempts);
    expect(r).toMatchObject({ status: 'unavailable', signal: 'unavailable', forestShare: null, attempts: cfg.attempts });
    expect(r.outcome).toBe(cfg.outcomes.unavailable);
    expect(r.outcome).not.toBe('blocked');
    expect(r.error).toContain('ECONNRESET');
    expect(cache.size()).toBe(0);
  });

  it('gives up on a map that does not answer within the time limit', async () => {
    const slow: FetchLike = (_url, init) =>
      new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
    const t0 = Date.now();
    const r = (await screenPlot(plot, deps(slow, { rules: { ...cfg, timeoutMs: 40 } })))!;
    expect(r).toMatchObject({ status: 'unavailable', attempts: cfg.attempts });
    expect(Date.now() - t0).toBeLessThan(5_000);
  });

  it('inside a resolver budget, shortens the second attempt to the time left and stops when it is spent (D34)', async () => {
    let clock = 0;
    const waits: number[] = [];
    // Each failed attempt «takes» 15 s of the fake clock; the signal timeout tells us how long fetchTile allowed.
    const failing: FetchLike = async () => {
      clock += 15_000;
      return { status: 500, arrayBuffer: async () => new ArrayBuffer(0) };
    };
    const spy: FetchLike = (url, init) => {
      waits.push(clock);
      return failing(url, init);
    };
    const r = (await screenPlot(plot, deps(spy, { now: () => clock, budgetMs: 23_000, rules: { ...cfg, attempts: 3 } })))!;
    // 0 s → attempt 1 (15 s used), 15 s → attempt 2 with 8 s left (ends at 30 s), then the budget is spent: no attempt 3.
    expect(waits).toEqual([0, 15_000]);
    expect(r).toMatchObject({ status: 'unavailable', attempts: 2, outcome: cfg.outcomes.unavailable });
  });

  it('reads invokeBudgetMs from config and keeps it under the 25 s resolver limit', () => {
    expect(cfg.invokeBudgetMs).toBe(rules.screening.invokeBudgetMs);
    expect(cfg.invokeBudgetMs).toBeLessThan(25_000);
    expect(() => parseScreeningRules({ ...rules.screening, invokeBudgetMs: 0 })).toThrow(/invokeBudgetMs/);
  });

  it('treats a tile of the wrong size as a failure', async () => {
    const tiny = encode({ ...image(2, 2, () => true), depth: 8 });
    const r = (await screenPlot(plot, deps(async () => ({ status: 200, arrayBuffer: async () => tiny.slice().buffer }))))!;
    expect(r.status).toBe('unavailable');
    expect(r.error).toMatch(/^size/);
  });

  it('returns null for a plot with nothing to screen', async () => {
    expect(await screenPlot(plotOf({ type: 'LineString', coordinates: [[0, 0], [1, 1]] }), deps(westHalfWms().fetch))).toBeNull();
  });
});

describe('screening text', () => {
  it('has an EN and BM sentence for every signal', async () => {
    const { SIGNALS } = await import('../src/screening/screen.js');
    for (const lang of ['en', 'ms']) {
      const cat = JSON.parse(await readFile(new URL(`../locales/${lang}.json`, import.meta.url), 'utf8'));
      for (const s of SIGNALS) expect(cat.screening.signal[s], `${lang} ${s}`).toBeTruthy();
      expect(cat.screening.assumedBuffer).toContain('{ha}');
    }
  });
});
