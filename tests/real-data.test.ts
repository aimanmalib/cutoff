import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rules from '../config/rules.json' with { type: 'json' };
import realData from '../config/real-data.json' with { type: 'json' };
import { defaultEngine } from '../engine/bundled.js';
import { decisionRules } from '../engine/index.js';
import { checkOutline, rowOf, summarise, type Summary } from '../src/real-data/measure.js';
import { commodityOf, geoJsonOf, outlineOf, overpassQuery, sample, type OsmWay, type Outline, type RealDataConfig } from '../src/real-data/osm.js';
import { BLOCK_END, BLOCK_START, renderBlock, sentenceDeck, sentenceEn, sentenceMs, withBlock } from '../src/real-data/report.js';

// PELAN N4: the OpenStreetMap measurement script (scripts/real-data/ukur.mjs) and the numbers it publishes. The run itself
// needs Overpass and the JRC map, so CI locks the pure parts and ties every published sentence to ringkasan.json.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8');
const cfg = realData as RealDataConfig;
const decision = decisionRules(rules.decision, rules.screening.evidenceSharePct);

/** A closed square way of about side metres near lon, lat, OSM-shaped. */
const way = (id: number, tags: Record<string, string>, lon = 102.25, lat = 2.75, side = 200, closed = true): OsmWay => {
  const d = side / 111_320;
  const pts = [[lon, lat], [lon + d, lat], [lon + d, lat + d], [lon, lat + d]].map(([x, y]) => ({ lon: x!, lat: y! }));
  return { type: 'way', id, tags, nodes: closed ? [1, 2, 3, 4, 1] : [1, 2, 3, 4, 5], geometry: closed ? [...pts, pts[0]!] : [...pts, { lon, lat: lat - d }] };
};
const outline = (w: OsmWay, country = 'MY') => outlineOf(cfg, country, w) as Outline;

describe('OpenStreetMap outlines (src/real-data/osm.ts)', () => {
  it('asks Overpass once per country for every listed landuse with a commodity trees= or crop= value', () => {
    const q = overpassQuery(cfg, 'CI');
    expect(q).toContain('area["ISO3166-1"="CI"][admin_level=2]');
    expect(q).toContain(`[timeout:${cfg.timeoutS}]`);
    expect(q).toMatch(/out geom;$/);
    for (const v of ['orchard', 'oil_palms', 'rubber_trees', 'cacao', 'coffee']) expect(q).toContain(v);
    expect(() => overpassQuery(cfg, 'Malaysia')).toThrow(RangeError);
  });

  it('gives a way exactly one commodity or a reason it has none', () => {
    expect(commodityOf(cfg, { trees: 'oil_palms' })).toBe('oil palm');
    expect(commodityOf(cfg, { crop: 'palm_oil' })).toBe('oil palm');
    expect(commodityOf(cfg, { trees: 'coconut_palms;oil_palms' })).toBe('oil palm');
    expect(commodityOf(cfg, { trees: 'rubber_trees', crop: 'rubber' })).toBe('rubber');
    expect(commodityOf(cfg, { trees: 'oil_palms;rubber_trees' })).toBe('mixedCommodity');
    expect(commodityOf(cfg, { trees: 'durian_trees' })).toBe('noCommodity');
    expect(commodityOf(cfg, {})).toBe('noCommodity');
  });

  it('keeps closed ways only, at the 7 decimal places OSM stores', () => {
    expect(outlineOf(cfg, 'MY', way(1, { trees: 'oil_palms' }, 102.25, 2.75, 200, false))).toBe('notClosed');
    expect(outlineOf(cfg, 'MY', { type: 'way', id: 2, tags: { trees: 'oil_palms' } })).toBe('noGeometry');
    const o = outline(way(3, { trees: 'oil_palms' }));
    expect(o).toMatchObject({ country: 'MY', commodity: 'oil palm', wayId: 3 });
    expect(o.ring[0]).toEqual(o.ring[o.ring.length - 1]);
    const text = geoJsonOf(o);
    expect(text).toContain('[102.2500000,2.7500000]');
    expect(text).not.toMatch(/"(name|landuse|trees)"/); // no OSM tags copied into the file
  });

  it('draws the same sample whatever order Overpass answered in, at most perCell per country × commodity', () => {
    const many = Array.from({ length: 40 }, (_, i) => outline(way(1000 + i, { trees: i % 4 ? 'oil_palms' : 'rubber_trees' }, 102 + i / 100)));
    const small = { ...cfg, sample: { seed: 7, perCell: 5 } };
    const a = sample(many, small);
    expect(sample([...many].reverse(), small).map((o) => o.wayId)).toEqual(a.map((o) => o.wayId));
    expect(a.filter((o) => o.commodity === 'oil palm')).toHaveLength(5);
    expect(a.filter((o) => o.commodity === 'rubber')).toHaveLength(5);
    expect(sample(many, { ...small, sample: { seed: 8, perCell: 5 } }).map((o) => o.wayId)).not.toEqual(a.map((o) => o.wayId));
  });
});

describe('measurement (src/real-data/measure.ts)', () => {
  const engine = defaultEngine();
  const good = outline(way(10, { trees: 'oil_palms' }));

  it('a clean mapped outline passes the geometry checks with the declaration filled in', () => {
    const r = checkOutline(engine, good, cfg);
    expect(r.outcome).toBe('pass');
    expect(rowOf(good, r, { status: 'done', signal: 'none', forestShare: 0 }, decision).decision).toBe('complete');
  });

  it('forest on the 2020 map needs review; a self-crossing outline is Blocked', () => {
    const r = checkOutline(engine, good, cfg);
    expect(rowOf(good, r, { status: 'done', signal: 'forest', forestShare: 0.4 }, decision)).toMatchObject({ decision: 'review', signal: 'forest' });
    const bow: Outline = { ...good, wayId: 11, ring: [[102.25, 2.75], [102.252, 2.752], [102.252, 2.75], [102.25, 2.752], [102.25, 2.75]] };
    const row = rowOf(bow, checkOutline(engine, bow, cfg), null, decision);
    expect(row.decision).toBe('blocked');
    expect(row.findings).toContain('G4.selfCrossing');
  });

  it('adds rows up per check, decision, signal and cell', () => {
    const rows = [
      { cell: 'MY · oil palm', findings: ['G3.fewDecimals', 'G7.nearBorder'], decision: 'review' as const, signal: 'none' as const, share: 0 },
      { cell: 'MY · oil palm', findings: [], decision: 'review' as const, signal: 'forest' as const, share: 0.62 },
      { cell: 'CI · rubber', findings: ['G4.selfCrossing', 'G4.selfCrossing'], decision: 'blocked' as const, signal: 'unavailable' as const, share: null },
    ];
    const frame = { 'CI · rubber': { matched: 9, sampled: 1 }, 'MY · oil palm': { matched: 20, sampled: 2 } };
    const s = summarise(rows, frame, { notClosed: 1, noGeometry: 0, noCommodity: 0, mixedCommodity: 2 }, { MY: 't' }, cfg);
    expect(s.plots).toBe(3);
    expect(s.countries).toBe(2);
    expect(s.checks.G4).toEqual({ plots: 1, reasons: { selfCrossing: 1 } });
    expect(s.checks.G7!.plots).toBe(1);
    expect(s.decisions).toEqual({ complete: 0, review: 2, blocked: 1 });
    expect(s.screening).toMatchObject({ screened: 3, forest: 1, none: 1, unavailable: 1, forestPct: 50 });
    expect(s.forestShare).toEqual({ under10: 0, from10to50: 0, over50: 1 });
    expect(s.byCell['MY · oil palm']).toEqual({ plots: 2, blocked: 0, review: 2, complete: 0, forest: 1 });
  });
});

describe('published numbers = data/real-data/ringkasan.json', () => {
  const summary = () => JSON.parse(read('data/real-data/ringkasan.json')) as Summary;

  it('the summary holds numbers only, no OpenStreetMap geometry', () => {
    const s = summary();
    expect(read('data/real-data/ringkasan.json')).not.toMatch(/coordinates|"lat"|"lon"|ring/);
    expect(s.plots).toBeGreaterThanOrEqual(300); // PELAN N4 target
    expect(s.decisions.blocked + s.decisions.review + s.decisions.complete).toBe(s.plots);
  });

  it('docs/REAL-DATA.md carries the block rendered from the summary (else: node scripts/real-data/ukur.mjs)', () => {
    const s = summary();
    const doc = read('docs/REAL-DATA.md');
    expect(withBlock(doc, renderBlock(s))).toBe(doc);
    expect(doc.indexOf(BLOCK_START)).toBeGreaterThan(0);
    expect(doc).toContain(BLOCK_END);
    expect(doc).toContain('© OpenStreetMap contributors');
    expect(doc).toMatch(/mapped outlines, not plots declared by suppliers/);
  });

  it('README (EN, BM) and the submission text carry the measured sentence', () => {
    const s = summary();
    const flat = (p: string) => read(p).replace(/\s+/g, ' ');
    expect(flat('README.md')).toContain(sentenceEn(s));
    expect(flat('docs/SUBMISSION.md')).toContain(sentenceEn(s));
    expect(flat('README.ms.md')).toContain(sentenceMs(s));
  });

  it('slide 2 of the deck (Potential Impact) carries the short measured sentence', () => {
    const deck = JSON.parse(read('deck/kandungan.json')) as { slaid: { kriteria?: string; poin?: string[] }[] };
    expect(deck.slaid[1]!.kriteria).toBe('Potential Impact');
    expect(deck.slaid[1]!.poin).toContain(sentenceDeck(summary()));
  });
});
