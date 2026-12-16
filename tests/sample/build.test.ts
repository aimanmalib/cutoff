// The one-click sample (PRD §5.7, H2 at unit level): data/sample.json is what the seed builds, it carries every fault
// PRD §5.7 names, and docs/JUDGES.md prints numbers read from it (one source).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import sample from '../../config/sample.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };
import { checkTitles, generate, withTable } from '../../src/sample/generate.js';
import { judgesTable, sampleNumbers, TABLE_END, TABLE_START } from '../../src/sample/numbers.js';
import type { SampleData } from '../../src/sample/build.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const d = data as unknown as SampleData;
const plots = d.sets.flatMap((s) => s.plots.map((p) => ({ ...p, set: s })));
const has = (check: string, reason: string) => plots.filter((p) => p.findings.some((f) => f.check === check && f.reason === reason));

describe('sample data (data/sample.json)', () => {
  it('is not stale: the seed, the stored 2020 answers and docs/JUDGES.md reproduce the committed files', async () => {
    const { stale } = await generate(root, { fetchMap: false, check: true });
    expect(stale).toEqual([]);
  });

  it('has the size PRD §5.7 asks for: 1 exporter, 6 suppliers, about 40 plots, 3+ countries and commodities, 5 shipments', () => {
    expect(d.exporter).toMatch(/\(sample\)$/);
    expect(new Set(d.sets.map((s) => s.supplier)).size).toBe(6);
    for (const s of d.sets) expect(s.supplier).toMatch(/\(sample\)$/);
    expect(plots.length).toBeGreaterThanOrEqual(36);
    expect(plots.length).toBeLessThanOrEqual(44);
    expect(new Set(d.sets.map((s) => s.country)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(d.sets.map((s) => s.commodity)).size).toBeGreaterThanOrEqual(3);
    expect(d.shipments).toHaveLength(5);
    expect(new Set(d.shipments.map((s) => s.decision))).toEqual(new Set(['complete', 'review', 'blocked']));
  });

  it('carries each required fault: swapped lat/lon file, point for a 6 ha plot, self-crossing ring, two-supplier overlap, forest 2020, < 6 digits', () => {
    const swapped = has('G7', 'swapped');
    expect(swapped.length).toBeGreaterThan(0);
    expect(new Set(swapped.map((p) => p.set.key)).size).toBe(1);
    expect(swapped.length).toBe(swapped[0]!.set.plots.length); // the whole file is swapped
    expect(has('G5', 'pointTooLarge').map((p) => p.areaHa)).toEqual([6]);
    expect(has('G4', 'selfCrossing')).toHaveLength(1);
    const overlap = has('G10', 'overlap');
    expect(overlap.length).toBeGreaterThan(0);
    for (const p of overlap) for (const f of p.findings.filter((x) => x.check === 'G10')) expect(f.params.supplier).not.toBe(p.set.supplier);
    const forest = plots.filter((p) => (p.screening?.forestShare ?? 0) * 100 >= rules.screening.evidenceSharePct);
    expect(forest).toHaveLength(1);
    const few = has('G3', 'fewDecimals');
    expect(new Set(few.map((p) => p.set.key)).size).toBe(1);
    expect(few.length).toBe(few[0]!.set.plots.length);
  });

  it('stores a dated 2020 answer for every plot that is not blocked, and none for blocked plots', () => {
    for (const p of plots) {
      const blocked = p.findings.some((f) => rules.decision.blockedOutcomes.includes(f.outcome));
      if (blocked) expect(p.screening).toBeNull();
      else {
        expect(p.screening?.status).toBe('done');
        expect(Date.parse(p.screening!.at)).not.toBeNaN();
        expect(p.screening!.imageUrl?.startsWith(rules.screening.wmsUrl)).toBe(true);
      }
    }
  });

  it('keeps the forest plot apart from the farm clusters (it sits in the protected forest of config forestCentre)', () => {
    const spec = sample.data.suppliers.find((s) => (s as { defects?: { forest?: unknown } }).defects?.forest)!;
    const centre = (spec as unknown as { defects: { forest: { centre: [number, number] } } }).defects.forest.centre;
    const forest = plots.find((p) => (p.screening?.forestShare ?? 0) > 0.5)!;
    const [lon, lat] = forest.polygons[0]![0]![0]!;
    expect(Math.abs(lon - centre[0])).toBeLessThan(0.01);
    expect(Math.abs(lat - centre[1])).toBeLessThan(0.01);
    expect(Math.abs(lon - spec.centre[0]!)).toBeGreaterThan(0.2);
  });
});

describe('docs/JUDGES.md numbers', () => {
  const n = sampleNumbers(d, rules.decision.blockedOutcomes, rules.screening.evidenceSharePct);

  it('prints the table built from data/sample.json, byte for byte', async () => {
    const doc = await readFile(path.join(root, 'docs/JUDGES.md'), 'utf8');
    const block = doc.slice(doc.indexOf(TABLE_START), doc.indexOf(TABLE_END) + TABLE_END.length);
    expect(block).toBe(judgesTable(d, n, checkTitles(en as never)));
  });

  it('the shipment that needs review leads with its forest plot (JUDGES step 4, H1p)', () => {
    const review = d.shipments.filter((x) => x.decision === 'review');
    expect(review.length).toBeGreaterThan(0);
    for (const x of review) expect(x.because[0]).toBe('forestNoEvidence');
  });

  it('counts what the data holds', () => {
    expect(n.plots).toBe(plots.length);
    expect(n.byDecision.complete + n.byDecision.review + n.byDecision.blocked).toBe(5);
    expect(n.forestPlots).toBe(1);
  });

  it('withTable replaces only the block between the markers', () => {
    expect(withTable(`a\n${TABLE_START}\nold\n${TABLE_END}\nb`, 'NEW')).toBe('a\nNEW\nb');
    expect(() => withTable('no markers', 'x')).toThrow(/numbers:start/);
  });
});
