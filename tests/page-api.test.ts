// Resolver `screen` behind the Cutoff page (src/page-api.ts): request checks, one plot per invoke, the invoke budget (D34),
// and the layer URL the page draws under the plot.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import rules from '../config/rules.json' with { type: 'json' };
import sources from '../config/sources.json' with { type: 'json' };
import probe from '../config/p0-probe.json' with { type: 'json' };
import { liveScreen } from '../src/sample-text.js';
import { readScreenRequest, screenOne, type PageDeps } from '../src/page-api.js';
import { parseScreeningRules } from '../src/screening/rules.js';
import type { FetchLike } from '../src/screening/tile.js';
import { memoryScreeningCache } from '../src/storage/screening-cache.js';
import { readGetMap, recordedTile, renderGetMap } from '../src/preview/fake-wms.js';

const cfg = parseScreeningRules(rules.screening);
const ring = [
  [-7.276758, 5.599219],
  [-7.274414, 5.599121],
  [-7.273633, 5.597949],
  [-7.274805, 5.596875],
  [-7.276562, 5.597168],
  [-7.277246, 5.598341],
  [-7.276758, 5.599219],
];
const tile = recordedTile(new Uint8Array(await readFile(new URL('./fixtures/jrc-gfc2020v4-tai-1024.png', import.meta.url))), probe.bbox);
const recorded: FetchLike = async (url) => {
  const req = readGetMap(url);
  const body = req ? renderGetMap(tile, req) : new Uint8Array();
  return { status: req ? 200 : 400, arrayBuffer: async () => body.slice().buffer };
};
const deps = (extra: Partial<PageDeps> = {}): PageDeps => ({
  rules: cfg,
  point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
  metresPerDegree: rules.geometry.metresPerDegree,
  notice: sources.screening.notice,
  maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
  fetch: recorded,
  ...extra,
});

describe('readScreenRequest', () => {
  it('accepts one polygon plot and one point plot', () => {
    const poly = readScreenRequest({ index: 3, kind: 'polygon', polygons: [[ring]] }, 10_000);
    expect(poly).toMatchObject({ index: 3, kind: 'polygon', geometryType: 'Polygon', malformed: false });
    const pt = readScreenRequest({ index: 0, kind: 'point', points: [[-7.27, 5.59]], areaHa: 2 }, 10_000);
    expect(pt).toMatchObject({ kind: 'point', geometryType: 'Point', properties: { __area: 2 } });
  });

  it('refuses a bad shape, coordinates outside WGS-84, an open ring and an oversized request', () => {
    expect(readScreenRequest(null, 10_000)).toMatch(/index/);
    expect(readScreenRequest({ index: -1, kind: 'polygon', polygons: [[ring]] }, 10_000)).toMatch(/index/);
    expect(readScreenRequest({ index: 0, kind: 'line', polygons: [[ring]] }, 10_000)).toMatch(/kind/);
    expect(readScreenRequest({ index: 0, kind: 'polygon', polygons: [[ring.slice(0, 3)]] }, 10_000)).toMatch(/polygons/);
    expect(readScreenRequest({ index: 0, kind: 'point', points: [[200, 5]] }, 10_000)).toMatch(/points/);
    expect(readScreenRequest({ index: 0, kind: 'point', points: [['a', 5]] }, 10_000)).toMatch(/points/);
    expect(readScreenRequest({ index: 0, kind: 'polygon', polygons: [[ring]] }, 50)).toMatch(/over the 50 byte limit/);
  });
});

describe('screenOne', () => {
  it('screens the synthetic demo plot over the recorded JRC tile: 29 % forest → Needs review through config', async () => {
    const reply = await screenOne({ index: 0, kind: 'polygon', polygons: [[ring]] }, deps());
    expect(reply.error).toBeUndefined();
    const r = reply.result!;
    expect(r.status).toBe('done');
    expect(Math.round((r.forestShare ?? 0) * 100)).toBe(29);
    expect(r.outcome).toBe(cfg.outcomes.forest);
    expect(r.notice).toBe(sources.screening.notice);
    const url = new URL(reply.imageUrl!);
    expect(url.origin + url.pathname).toBe(cfg.wmsUrl);
    expect(url.searchParams.get('BBOX')).toBe([r.bbox.minLat, r.bbox.minLon, r.bbox.maxLat, r.bbox.maxLon].join(','));
    expect(url.searchParams.get('WIDTH')).toBe(String(r.width));
  });

  it('labels a point without an Area with the assumed buffer, and uses a stated Area instead', async () => {
    const assumed = await screenOne({ index: 1, kind: 'point', points: [[-7.268125, 5.59231]] }, deps());
    expect(assumed.result?.assumedHa).toBe(rules.geometry.point.defaultHa);
    const stated = await screenOne({ index: 1, kind: 'point', points: [[-7.268125, 5.59231]], areaHa: 1 }, deps());
    expect(stated.result?.assumedHa).toBeNull();
    expect(stated.result!.pixelsInside).toBeLessThan(assumed.result!.pixelsInside);
  });

  it('returns an error, without calling the map or the schema guard, for a bad request', async () => {
    let calls = 0;
    let ready = 0;
    const reply = await screenOne(
      { index: 2, kind: 'polygon', polygons: 'x' },
      deps({ fetch: async () => (calls++, { status: 500, arrayBuffer: async () => new ArrayBuffer(0) }), ready: async () => void ready++ }),
    );
    expect(reply).toMatchObject({ index: 2, result: null, imageUrl: null });
    expect(reply.error).toMatch(/polygons/);
    expect(calls + ready).toBe(0);
  });

  it('runs the schema guard before the cache, and answers a repeat from the cache', async () => {
    const order: string[] = [];
    const cache = memoryScreeningCache();
    const watched = { get: async (fp: string) => (order.push('get'), cache.get(fp)), put: cache.put };
    const d = deps({ cache: watched, ready: async () => void order.push('ready') });
    await screenOne({ index: 0, kind: 'polygon', polygons: [[ring]] }, d);
    const again = await screenOne({ index: 0, kind: 'polygon', polygons: [[ring]] }, d);
    expect(order.slice(0, 2)).toEqual(['ready', 'get']);
    expect(again.result?.cached).toBe(true);
  });

  it('«Re-run live» reads the map again although an earlier answer is kept, and replaces that answer', async () => {
    const cache = memoryScreeningCache();
    let clock = Date.parse('2026-12-14T12:00:00.000Z');
    let reads = 0;
    const base = deps({ cache, now: () => clock });
    const d: PageDeps = { ...base, fetch: async (...args) => (reads++, base.fetch(...args)) };
    const request = { index: 0, kind: 'polygon' as const, polygons: [[ring]] };
    await screenOne(request, d);
    clock = Date.parse('2026-12-17T04:28:40.000Z');
    const again = await liveScreen(async () => d)({ kind: 'polygon', points: [], polygons: [[ring as [number, number][]]], areaHa: null });
    expect(again).toMatchObject({ status: 'done', at: '2026-12-17T04:28:40.000Z' });
    expect(reads).toBe(2);
    // The page now answers from the new read.
    expect((await screenOne(request, d)).result).toMatchObject({ cached: true, at: '2026-12-17T04:28:40.000Z' });
    expect(reads).toBe(2);
  });

  it('stops inside the invoke budget: a map that keeps failing is «unavailable», never blocked', async () => {
    let clock = 0;
    const slowFail: FetchLike = async () => {
      clock += 15_000;
      return { status: 503, arrayBuffer: async () => new ArrayBuffer(0) };
    };
    const reply = await screenOne({ index: 0, kind: 'polygon', polygons: [[ring]] }, deps({ fetch: slowFail, now: () => clock }));
    expect(reply.result).toMatchObject({ status: 'unavailable', outcome: cfg.outcomes.unavailable });
    expect(reply.result!.outcome).not.toBe('blocked');
    expect(clock).toBeLessThanOrEqual(cfg.invokeBudgetMs + 15_000);
  });
});

describe('preview map (fake-wms)', () => {
  it('inside the recorded box, samples the real tile pixel at each lon/lat', async () => {
    const { decode } = await import('fast-png');
    const box = probe.bbox;
    const req = { bbox: box, width: probe.width, height: probe.height };
    const out = decode(renderGetMap(tile, req));
    expect(Buffer.from(out.data as Uint8Array).equals(Buffer.from(tile.data))).toBe(true);
  }, 30_000); // PNG encode + decode of the full tile: 5 s timed out on a shared host under load (16 Dis, load 44)

  it('reads BBOX in WMS 1.3.0 lat,lon order and refuses junk', () => {
    expect(readGetMap('/wms?BBOX=5.5,-7.3,5.6,-7.2&WIDTH=10&HEIGHT=12')).toEqual({
      bbox: { minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 },
      width: 10,
      height: 12,
    });
    expect(readGetMap('/wms?BBOX=1,2,3&WIDTH=10&HEIGHT=12')).toBeNull();
    expect(readGetMap('/wms?BBOX=1,2,3,4&WIDTH=0&HEIGHT=12')).toBeNull();
  });
});
