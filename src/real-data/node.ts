// PELAN N4, Node side: Overpass answers (cached outside git), the JRC forest screening the app uses, and the files the
// run writes. Bundled and run by scripts/real-data/ukur.mjs; not part of the Forge app.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import rules from '../../config/rules.json' with { type: 'json' };
import sources from '../../config/sources.json' with { type: 'json' };
import realData from '../../config/real-data.json' with { type: 'json' };
import { defaultEngine } from '../../engine/bundled.js';
import { decisionRules, parseGeoJson } from '../../engine/index.js';
import { parseScreeningRules } from '../screening/rules.js';
import { screenPlot, type ScreeningCache, type ScreeningResult } from '../screening/screen.js';
import type { FetchLike } from '../screening/tile.js';
import { checkOutline, rowOf, summarise, type FrameCount, type PlotRow, type Summary } from './measure.js';
import { cellOf, geoJsonOf, outlineOf, overpassQuery, sample, type Excluded, type OsmWay, type Outline, type RealDataConfig } from './osm.js';
import { renderBlock, sentenceEn, sentenceMs, withBlock } from './report.js';

export const config = realData as RealDataConfig;
const cacheDir = () => (process.env.CUTOFF_REAL_DATA_CACHE ?? config.cacheDir).replace(/^~(?=\/)/, homedir());
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface OverpassAnswer {
  osm3s?: { timestamp_osm_base?: string };
  elements: OsmWay[];
}

/** One country's Overpass answer: from the cache, or (with fetchMissing) one polite request. */
async function country(iso: string, fetchMissing: boolean, log: (m: string) => void): Promise<OverpassAnswer> {
  const file = join(cacheDir(), `${iso}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as OverpassAnswer;
  if (!fetchMissing) throw new Error(`no cached Overpass answer for ${iso} (${file}); run with --tarik`);
  let res: Response | undefined;
  let text = '';
  for (let attempt = 0; attempt <= config.retries; attempt++) {
    if (attempt > 0) {
      const wait = config.backoffMs * 2 ** (attempt - 1);
      log(`overpass ${iso}: HTTP ${res?.status}, waiting ${wait / 1000} s`);
      await sleep(wait);
    }
    log(`overpass ${iso} …`);
    res = await fetch(config.overpassUrl, {
      method: 'POST',
      headers: { 'User-Agent': config.userAgent, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data: overpassQuery(config, iso) }),
      signal: AbortSignal.timeout((config.timeoutS + 30) * 1000),
    });
    text = await res.text();
    if (![429, 502, 503, 504].includes(res.status)) break;
  }
  if (res?.status !== 200 || !text.trimStart().startsWith('{')) throw new Error(`Overpass ${iso}: HTTP ${res?.status} ${text.slice(0, 200)}`);
  const answer = JSON.parse(text) as OverpassAnswer;
  if (text.includes('"remark"') && /runtime error|timed out/i.test(text.slice(-2000))) throw new Error(`Overpass ${iso}: incomplete answer`);
  mkdirSync(cacheDir(), { recursive: true });
  writeFileSync(file, text);
  log(`overpass ${iso}: ${answer.elements.length} ways`);
  await sleep(config.pauseMs);
  return answer;
}

function fileCache(): ScreeningCache {
  const dir = join(cacheDir(), 'screen');
  mkdirSync(dir, { recursive: true });
  return {
    async get(fp) {
      const f = join(dir, `${fp}.json`);
      return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as ScreeningResult) : null;
    },
    async put(fp, result) {
      writeFileSync(join(dir, `${fp}.json`), JSON.stringify(result));
    },
  };
}

export interface RunResult {
  summary: Summary;
  stale: string[];
  en: string;
  ms: string;
}

export interface Drawn {
  pulled: Record<string, string>;
  excluded: Record<Excluded, number>;
  outlines: Outline[];
  drawn: Outline[];
}

/** Every country's outlines (cache, or one Overpass request each with fetchMissing) and the seeded sample. */
export async function drawOutlines(fetchMissing: boolean, log: (m: string) => void): Promise<Drawn> {
  const pulled: Record<string, string> = {};
  const excluded: Record<Excluded, number> = { notClosed: 0, noGeometry: 0, noCommodity: 0, mixedCommodity: 0 };
  const outlines: Outline[] = [];
  for (const { iso } of config.countries) {
    const answer = await country(iso, fetchMissing, log);
    pulled[iso] = answer.osm3s?.timestamp_osm_base ?? 'unknown';
    for (const way of answer.elements) {
      const o = outlineOf(config, iso, way);
      if (typeof o === 'string') excluded[o]++;
      else outlines.push(o);
    }
  }
  return { pulled, excluded, outlines, drawn: sample(outlines, config) };
}

/** The JRC screening the app runs, on one outline (file cache first; a miss asks the map). */
export async function screenOutline(o: Outline, cache: ScreeningCache = fileCache()): Promise<ScreeningResult | null> {
  const parsed = parseGeoJson(geoJsonOf(o));
  const plot = parsed.ok ? parsed.plots[0] : undefined;
  if (!plot) return null;
  const r = await screenPlot(plot, {
    rules: parseScreeningRules(rules.screening),
    point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
    metresPerDegree: rules.geometry.metresPerDegree,
    notice: sources.screening.notice,
    fetch: fetch as unknown as FetchLike,
    cache,
  });
  if (r && !r.cached) await sleep(config.screening.pauseMs);
  return r;
}

export async function run(root: string, opts: { fetchMissing: boolean; check: boolean; log: (m: string) => void }): Promise<RunResult> {
  const { pulled, excluded, outlines, drawn } = await drawOutlines(opts.fetchMissing, opts.log);
  const frame: Record<string, FrameCount> = {};
  for (const o of outlines) (frame[cellOf(o)] ??= { matched: 0, sampled: 0 }).matched++;
  for (const o of drawn) frame[cellOf(o)]!.sampled++;
  const sortedFrame = Object.fromEntries(Object.entries(frame).sort(([a], [b]) => a.localeCompare(b)));

  const engine = defaultEngine();
  const decision = decisionRules(rules.decision, rules.screening.evidenceSharePct);
  const cache = fileCache();
  const rows: PlotRow[] = [];
  for (const [i, o] of drawn.entries()) {
    const report = checkOutline(engine, o, config);
    const r = await screenOutline(o, cache);
    rows.push(rowOf(o, report, r ? { status: r.status, signal: r.signal, forestShare: r.forestShare } : null, decision));
    if ((i + 1) % 50 === 0) opts.log(`checked + screened ${i + 1} / ${drawn.length}`);
  }
  const summary = summarise(rows, sortedFrame, excluded, pulled, config);
  return { summary, stale: write(root, summary, opts.check), en: sentenceEn(summary), ms: sentenceMs(summary) };
}

/** Writes (or, with check, compares) data/real-data/ringkasan.json and the generated block of docs/REAL-DATA.md. */
export function write(root: string, summary: Summary, check: boolean): string[] {
  const stale: string[] = [];
  const json = `${JSON.stringify(summary, null, 2)}\n`;
  const jsonFile = join(root, 'data/real-data/ringkasan.json');
  const docFile = join(root, 'docs/REAL-DATA.md');
  const doc = withBlock(readFileSync(docFile, 'utf8'), renderBlock(summary));
  for (const [file, text] of [[jsonFile, json], [docFile, doc]] as const) {
    const now = existsSync(file) ? readFileSync(file, 'utf8') : '';
    if (now === text) continue;
    stale.push(file.slice(root.length + 1));
    if (!check) {
      mkdirSync(join(file, '..'), { recursive: true });
      writeFileSync(file, text);
    }
  }
  return stale;
}
