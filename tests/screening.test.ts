import { describe, expect, it } from 'vitest';
import { encode } from 'fast-png';
import rules from '../config/rules.json' with { type: 'json' };
import { getMapUrl } from '../src/screening/wms.js';
import { parseScreeningRules } from '../src/screening/rules.js';
import { countColour } from '../src/screening/pixels.js';
import { probe, type FetchLike } from '../src/screening/probe.js';
import { cjsDefault } from '../src/cjs-default.js';

const cfg = parseScreeningRules(rules.screening);
const box = { minLat: 5.5, minLon: -7.3, maxLat: 5.6, maxLon: -7.2 };
const forest = cfg.forestRgba;

function png(width: number, height: number, forestCount: number): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < forestCount; i++) data.set(forest, i * 4);
  return encode({ width, height, data, channels: 4, depth: 8 });
}

function fakeFetch(status: number, body: Uint8Array): FetchLike {
  return async () => ({ status, arrayBuffer: async () => body.slice().buffer });
}

describe('config/rules.json screening block', () => {
  it('has every field the backend reads, with sane types', () => {
    expect(cfg.wmsUrl).toMatch(/^https:\/\//);
    expect(cfg.forestRgba).toHaveLength(4);
    expect(cfg.maxImagePx).toBeGreaterThan(0);
    expect(cfg.timeoutMs).toBeGreaterThan(0);
    expect(cfg.attempts).toBeGreaterThanOrEqual(1);
  });
});

describe('getMapUrl', () => {
  it('puts the bounding box in WMS 1.3.0 EPSG:4326 axis order (lat, lon)', () => {
    const url = new URL(getMapUrl(cfg, box, 256, 128));
    expect(url.origin + url.pathname).toBe(cfg.wmsUrl);
    expect(url.searchParams.get('BBOX')).toBe('5.5,-7.3,5.6,-7.2');
    expect(url.searchParams.get('REQUEST')).toBe('GetMap');
    expect(url.searchParams.get('LAYERS')).toBe(cfg.layer);
    expect(url.searchParams.get('CRS')).toBe(cfg.crs);
    expect(url.searchParams.get('WIDTH')).toBe('256');
    expect(url.searchParams.get('HEIGHT')).toBe('128');
    expect(url.searchParams.get('TRANSPARENT')).toBe('TRUE');
    expect(url.searchParams.has('STYLES')).toBe(true);
  });

  it('rejects an empty or inverted box', () => {
    expect(() => getMapUrl(cfg, { ...box, maxLat: box.minLat }, 10, 10)).toThrow(RangeError);
    expect(() => getMapUrl(cfg, { ...box, minLon: -7.1 }, 10, 10)).toThrow(RangeError);
  });

  it('rejects a box outside WGS-84', () => {
    expect(() => getMapUrl(cfg, { minLat: 89, minLon: 0, maxLat: 91, maxLon: 1 }, 10, 10)).toThrow(RangeError);
  });

  it('rejects image sides above the configured maximum or not whole', () => {
    expect(() => getMapUrl(cfg, box, cfg.maxImagePx + 1, 10)).toThrow(RangeError);
    expect(() => getMapUrl(cfg, box, 10, 0)).toThrow(RangeError);
    expect(() => getMapUrl(cfg, box, 10.5, 10)).toThrow(RangeError);
    expect(() => getMapUrl(cfg, box, cfg.maxImagePx, cfg.maxImagePx)).not.toThrow();
  });
});

describe('countColour', () => {
  it('counts only exact opaque matches in RGBA data', () => {
    const data = [...forest, 0, 0, 0, 0, forest[0], forest[1], forest[2], 128, ...forest];
    expect(countColour({ width: 2, height: 2, channels: 4, data }, forest)).toEqual({ match: 2, total: 4 });
  });

  it('treats RGB data as opaque', () => {
    const data = [forest[0], forest[1], forest[2], 1, 2, 3];
    expect(countColour({ width: 2, height: 1, channels: 3, data }, forest)).toEqual({ match: 1, total: 2 });
  });

  it('rejects data shorter than the stated size and odd channel counts', () => {
    expect(() => countColour({ width: 2, height: 2, channels: 4, data: [1, 2, 3] }, forest)).toThrow(RangeError);
    expect(() => countColour({ width: 1, height: 1, channels: 2, data: [1, 2] }, forest)).toThrow(RangeError);
  });
});

describe('probe', () => {
  const input = { bbox: box, width: 8, height: 4 };

  it('fetches, decodes and counts forest pixels, recording size and sha256', async () => {
    const body = png(8, 4, 5);
    const r = await probe(cfg, input, fakeFetch(200, body));
    expect(r.ok).toBe(true);
    expect(r.forestPixels).toBe(5);
    expect(r.totalPixels).toBe(32);
    expect(r.bytes).toBe(body.length);
    expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(r.layer).toBe(cfg.layer);
  });

  it('reports a non-200 answer without decoding', async () => {
    const r = await probe(cfg, input, fakeFetch(500, new TextEncoder().encode('error')));
    expect(r).toMatchObject({ ok: false, status: 500, error: 'HTTP 500', forestPixels: 0 });
  });

  it('reports a body that is not a PNG', async () => {
    const r = await probe(cfg, input, fakeFetch(200, new TextEncoder().encode('<ServiceException/>')));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/^decode:/);
  });

  it('reports a network failure', async () => {
    const r = await probe(cfg, input, async () => {
      throw new Error('socket hang up');
    });
    expect(r).toMatchObject({ ok: false, status: 0 });
    expect(r.error).toContain('socket hang up');
  });
});

describe('cjsDefault', () => {
  it('unwraps exports.default and passes plain values through', () => {
    class A {}
    expect(cjsDefault<typeof A>({ default: A })).toBe(A);
    expect(cjsDefault<typeof A>(A)).toBe(A);
  });
});

describe('recorded JRC tile (tests/fixtures/jrc-gfc2020v4-tai-1024.png)', () => {
  // The exact PNG the Forge runtime fetched in P0 §3 (same sha256, docs/P0.md): 1024² over 5.5–5.6 N, 7.3–7.2 W.
  it('decodes to the forest count the Forge runtime reported', async () => {
    const { readFile } = await import('node:fs/promises');
    const body = new Uint8Array(await readFile(new URL('./fixtures/jrc-gfc2020v4-tai-1024.png', import.meta.url)));
    const r = await probe(cfg, { bbox: box, width: 1024, height: 1024 }, fakeFetch(200, body));
    expect(r.sha256).toBe('4a7b2b6cb8f9a42d90c4f43ff367240afae7d1bd459dcf47be7550c09efec7eb');
    expect(r).toMatchObject({ ok: true, forestPixels: 398677, totalPixels: 1048576 });
  });
});
