#!/usr/bin/env node
// Builds what the demo site's /try, /judges and /deck pages need from the repository's own sources (one source each):
//   site/public/engine/cutoff-engine.js   src/site/bundle.ts = the app's engine, decision and pixel count, for the browser
//   site/public/engine/borders.json       data/borders-ne50m.json (country outlines for G7/G8)
//   site/public/engine/forest-tile.bin    the recorded JRC GFC2020 v4 window, one bit per pixel (forest or not)
//   site/content/judges.md, deck.pdf      docs/JUDGES.md and docs/deck.pdf, served by the site after site.publicAt
//   site/content/<slug>.md                docs/<file> for each entry of site/data/guide-docs.json (/judges/<slug>)
//   site/data/try.json                    asset URLs (?v=hash), texts from locales/, examples with the numbers they give
// The examples' expected numbers come from running the built bundle itself in a sandbox, so the page and its e2e test
// read the same answers the engine gives.
//   node scripts/jana-laman.mjs           write every file
//   node scripts/jana-laman.mjs --semak   exit 1 when any file is stale
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { decode } from 'fast-png';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (f) => path.join(root, f);
const read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 10);

/** GeoJSON as a person would paste it: one position per line, numbers as written. */
export function geojsonText(features) {
  const pos = (p) => `[${p.map((n) => n.toFixed(6)).join(', ')}]`;
  const coords = (g) => {
    if (g.type === 'Point') return pos(g.coordinates);
    const ring = (r, pad) => `[\n${r.map((p) => `${pad}  ${pos(p)}`).join(',\n')}\n${pad}]`;
    if (g.type === 'Polygon') return `[\n${g.coordinates.map((r) => `          ${ring(r, '          ').trimStart()}`).join(',\n')}\n        ]`;
    return JSON.stringify(g.coordinates);
  };
  const feature = (f) =>
    `    {\n      "type": "Feature",\n      "properties": ${JSON.stringify(f.properties)},\n      "geometry": {\n        "type": "${f.geometry.type}",\n        "coordinates": ${coords(f.geometry)}\n      }\n    }`;
  return `{\n  "type": "FeatureCollection",\n  "features": [\n${features.map(feature).join(',\n')}\n  ]\n}\n`;
}

function packTile(file, sha, forest) {
  const bytes = readFileSync(at(file));
  const got = createHash('sha256').update(bytes).digest('hex');
  if (got !== sha) throw new Error(`tile sha256 ${got} differs from try-input.json`);
  const img = decode(bytes);
  const n = img.width * img.height;
  const bits = new Uint8Array(Math.ceil(n / 8));
  for (let p = 0; p < n; p++) {
    const i = p * img.channels;
    if ([0, 1, 2, 3].every((k) => img.data[i + k] === forest[k])) bits[p >> 3] |= 1 << (7 - (p & 7));
  }
  return { bits: Buffer.from(bits), size: img.width };
}

function bundle() {
  const out = buildSync({
    entryPoints: [at('src/site/bundle.ts')],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'CutoffEngine',
    platform: 'browser',
    target: ['es2020', 'safari15'],
    minify: true,
    legalComments: 'none',
    resolveExtensions: ['.ts', '.js', '.json'],
    logLevel: 'warning',
  });
  return Buffer.from(out.outputFiles[0].contents);
}

const pick = (locale) => {
  const l = read(`locales/${locale}.json`);
  return {
    checks: l.checks,
    outcome: l.outcome,
    screening: l.screening,
    reason: l.panel.reason,
    actor: l.panel.actor,
    decision: l.panel.outcome,
  };
};

export function buildSite() {
  const input = read('site/data/try-input.json');
  const rules = read('config/rules.json');
  const sources = read('config/sources.json');
  const script = bundle();
  const borders = readFileSync(at('data/borders-ne50m.json'));
  const { bits, size } = packTile(input.tile.file, input.tile.sha256, rules.screening.forestRgba);
  if (size !== input.tile.size) throw new Error(`tile is ${size} px, try-input.json says ${input.tile.size}`);
  const judges = readFileSync(at('docs/JUDGES.md'));
  const deck = readFileSync(at('docs/deck.pdf'));

  // Run the built bundle (not the sources) so the expected numbers are what a visitor's browser computes.
  const sandbox = { TextEncoder, TextDecoder };
  vm.runInNewContext(`${script.toString('utf8')}\nthis.CutoffEngine = CutoffEngine;`, sandbox);
  const tile = { bbox: input.tile.bbox, size };
  const kit = sandbox.CutoffEngine.createSiteKit(JSON.parse(borders.toString('utf8')), new Uint8Array(bits), tile);
  const examples = input.examples.map((ex) => {
    const text = geojsonText(ex.features);
    const { report, screening, decision } = kit.check(text, input.context, ex.label);
    const s = screening[0];
    return {
      id: ex.id,
      label: ex.label,
      text,
      expected: {
        decision: decision.outcome,
        reasons: decision.reasons.length,
        checks: [...new Set(decision.reasons.filter((r) => r.check).map((r) => r.check))],
        forestPercent: s ? Math.round(s.forestShare * 1000) / 10 : null,
        areaHa: report.plots[0]?.areaHa === null || report.plots[0] === undefined ? null : Math.round(report.plots[0].areaHa * 100) / 100,
      },
    };
  });
  const covered = new Set(examples.map((e) => e.expected.decision));
  for (const d of ['complete', 'review', 'blocked']) if (!covered.has(d)) throw new Error(`no example ends ${d}`);

  const files = new Map([
    ['site/public/engine/cutoff-engine.js', script],
    ['site/public/engine/borders.json', borders],
    ['site/public/engine/forest-tile.bin', bits],
    ['site/content/judges.md', judges],
    ...Object.entries(read('site/data/guide-docs.json').docs).map(([file, slug]) => [`site/content/${slug}.md`, readFileSync(at(`docs/${file}`))]),
    ['site/content/deck.pdf', deck],
  ]);
  const url = (f) => `/${path.relative('site/public', f)}?v=${hash(files.get(f))}`;
  const data = {
    _note: 'Generated by scripts/jana-laman.mjs from site/data/try-input.json, src/site/bundle.ts, config/, locales/ and data/. Do not edit.',
    assets: {
      script: url('site/public/engine/cutoff-engine.js'),
      borders: url('site/public/engine/borders.json'),
      tile: url('site/public/engine/forest-tile.bin'),
    },
    tile,
    map: input.map,
    notice: sources.screening.notice,
    documents: sources.documents,
    forestRgba: rules.screening.forestRgba,
    metresPerDegree: rules.geometry.metresPerDegree,
    attribution: sources.screening.attribution,
    context: input.context,
    maxBytes: rules.geometry.limits.fileBytes,
    texts: { en: pick('en'), ms: pick('ms') },
    examples,
  };
  files.set('site/data/try.json', Buffer.from(`${JSON.stringify(data, null, 1)}\n`));
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = buildSite();
  if (process.argv.includes('--semak')) {
    const stale = [...files].filter(([f, bytes]) => {
      try {
        return !readFileSync(at(f)).equals(bytes);
      } catch {
        return true;
      }
    });
    for (const [f] of stale) console.error(`stale: ${f} (run node scripts/jana-laman.mjs)`);
    process.exit(stale.length ? 1 : 0);
  }
  for (const [f, bytes] of files) {
    mkdirSync(path.dirname(at(f)), { recursive: true });
    writeFileSync(at(f), bytes);
  }
  const ex = JSON.parse(files.get('site/data/try.json').toString('utf8')).examples;
  for (const e of ex) console.log(e.id, JSON.stringify(e.expected));
}
