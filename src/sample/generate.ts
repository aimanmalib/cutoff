// Node side of scripts/jana-contoh.mjs: builds the sample (build.ts), fetches the 2020 map once for every new plot shape
// (--saring, the same screenPlot code the app runs), and writes data/sample.json, data/sample-screening.json and the
// numbers table of docs/JUDGES.md. --semak only reports what is stale.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { defaultEngine } from '../../engine/bundled.js';
import { decisionRules } from '../../engine/index.js';
import { parseScreeningRules } from '../screening/rules.js';
import { screenPlot } from '../screening/screen.js';
import type { FetchLike } from '../screening/tile.js';
import { getMapUrl } from '../screening/wms.js';
import { buildSample, type SampleSpec, type ScreeningBook } from './build.js';
import { judgesTable, sampleNumbers, TABLE_END, TABLE_START } from './numbers.js';

export const FILES = { data: 'data/sample.json', book: 'data/sample-screening.json', judges: 'docs/JUDGES.md' } as const;

export function sampleJson(value: unknown): string {
  return JSON.stringify(value, null, 1) + '\n';
}

/** Replaces the numbers block of docs/JUDGES.md (the markers must already be there). */
export function withTable(doc: string, table: string): string {
  const a = doc.indexOf(TABLE_START);
  const b = doc.indexOf(TABLE_END);
  if (a < 0 || b < a) throw new Error(`docs/JUDGES.md has no ${TABLE_START} … ${TABLE_END} block`);
  return doc.slice(0, a) + table + doc.slice(b + TABLE_END.length);
}

/** checks.<id>.title of a locale file. */
export function checkTitles(locale: { checks: Record<string, { title?: string }> }): Record<string, string> {
  return Object.fromEntries(Object.entries(locale.checks).flatMap(([id, c]) => (c.title ? [[id, c.title]] : [])));
}

export async function generate(root: string, opts: { fetchMap: boolean; check: boolean }): Promise<{ stale: string[]; fetched: number }> {
  const at = (f: string) => path.join(root, f);
  const read = (f: string) => JSON.parse(readFileSync(at(f), 'utf8'));
  const spec = read('config/sample.json').data as SampleSpec;
  const rules = read('config/rules.json');
  const sources = read('config/sources.json');
  const screening = parseScreeningRules(rules.screening);
  const env = {
    engine: defaultEngine(),
    decision: decisionRules(rules.decision, rules.screening.evidenceSharePct),
    metresPerDegree: rules.geometry.metresPerDegree,
    skipScreening: rules.decision.blockedOutcomes,
  };
  const book: ScreeningBook = existsSync(at(FILES.book)) ? read(FILES.book).plots : {};
  let built = buildSample(spec, book, env);
  let fetched = 0;
  if (built.unscreened.length && opts.fetchMap && !opts.check) {
    const fetchImpl: FetchLike = (url, init) => fetch(url, init);
    for (const u of built.unscreened) {
      const r = await screenPlot(u.plot, {
        rules: screening,
        point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
        metresPerDegree: rules.geometry.metresPerDegree,
        notice: sources.screening.notice,
        fetch: fetchImpl,
      });
      if (!r || r.status !== 'done') throw new Error(`${u.label}: the 2020 map did not answer (${r?.error ?? 'no area'}) — run again later`);
      const { status, signal, forestShare, layer, at: when, bbox, width, height, metresPerPixel, assumedHa, centrePixel, notice } = r;
      book[u.label] = {
        shape: u.shape,
        screening: { status, signal, forestShare, layer, at: when, bbox, width, height, metresPerPixel, assumedHa, centrePixel, notice, imageUrl: getMapUrl(screening, bbox, width, height) },
      };
      fetched++;
      console.log(`${u.label}: forest ${(r.forestShare! * 100).toFixed(1)} % of ${r.pixelsInside} pixels (${signal})`);
    }
    built = buildSample(spec, book, env);
  }
  if (built.unscreened.length) throw new Error(`plots without a 2020 screening: ${built.unscreened.map((u) => u.label).join(', ')} — run: node scripts/jana-contoh.mjs --saring`);
  const labels = new Set(built.data.sets.flatMap((s) => s.plots.map((p) => p.label)));
  const keptBook = Object.fromEntries(Object.entries(book).filter(([label]) => labels.has(label)).sort(([a], [b]) => (a < b ? -1 : 1)));
  const numbers = sampleNumbers(built.data, rules.decision.blockedOutcomes, rules.screening.evidenceSharePct);
  const out: Record<string, string> = {
    [FILES.data]: sampleJson(built.data),
    [FILES.book]: sampleJson({ _note: 'JRC GFC2020 v4 answers for the sample plots, fetched by scripts/jana-contoh.mjs --saring. at = when the map was read.', plots: keptBook }),
    [FILES.judges]: withTable(readFileSync(at(FILES.judges), 'utf8'), judgesTable(built.data, numbers, checkTitles(read('locales/en.json')))),
  };
  const stale = Object.entries(out)
    .filter(([f, text]) => !existsSync(at(f)) || readFileSync(at(f), 'utf8') !== text)
    .map(([f]) => f);
  if (!opts.check) for (const f of stale) writeFileSync(at(f), out[f]!);
  return { stale, fetched };
}
