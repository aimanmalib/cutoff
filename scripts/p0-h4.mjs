// H4 live measurement (PELAN C5h). Calls the development-only webtrigger cutoff-p0-screen:
//   cold  = 20 synthetic 5 ha plots, new seed (new geometry, empty cache), one call per plot, in order;
//   warm  = the same 20 plots again (same seed) → answered from the Forge SQL cache;
//   hold  = calls that only wait N ms inside the function, to find the function time limit (optional list).
// URL is kept outside the repo (~/.config/cutoff/p0-screen.url, 0600). Writes JSONL evidence and prints a summary.
//   node scripts/p0-h4.mjs <out.jsonl> [holdMs,holdMs,...]
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const out = process.argv[2] ?? 'docs/bukti/c5h/h4.jsonl';
const holds = (process.argv[3] ?? '').split(',').filter(Boolean).map(Number);
const url = (await readFile(path.join(os.homedir(), '.config/cutoff/p0-screen.url'), 'utf8')).trim();
const seed = Math.floor(Date.now() / 1000) % 1_000_000_000;
const PLOTS = 20;
await writeFile(out, '');

async function call(phase, params) {
  const t0 = performance.now();
  let status = 0;
  let body = null;
  try {
    const res = await fetch(`${url}?${new URLSearchParams(params)}`, { method: 'POST', signal: AbortSignal.timeout(180_000) });
    status = res.status;
    const text = await res.text();
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text.slice(0, 200) };
    }
  } catch (err) {
    body = { clientError: String(err) };
  }
  const row = { phase, at: new Date().toISOString(), httpStatus: status, roundTripMs: Math.round(performance.now() - t0), ...body };
  await appendFile(out, JSON.stringify(row) + '\n');
  return row;
}

const p95 = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)];
};
const rows = { cold: [], warm: [] };
for (const phase of ['cold', 'warm']) {
  for (let i = 0; i < PLOTS; i++) rows[phase].push(await call(phase, { i: String(i), seed: String(seed) }));
}
const summary = { seed };
for (const phase of ['cold', 'warm']) {
  const ok = rows[phase].filter((r) => r.httpStatus === 200);
  summary[phase] = {
    calls: rows[phase].length,
    ok: ok.length,
    cached: ok.filter((r) => r.cached).length,
    p95WallMs: p95(ok.map((r) => r.wallMs)),
    maxWallMs: Math.max(...ok.map((r) => r.wallMs)),
    p95RoundTripMs: p95(ok.map((r) => r.roundTripMs)),
    signals: ok.reduce((m, r) => ((m[r.signal] = (m[r.signal] ?? 0) + 1), m), {}),
  };
}
summary.hold = [];
for (const h of holds) {
  const r = await call('hold', { hold: String(h) });
  summary.hold.push({ holdMs: h, httpStatus: r.httpStatus, roundTripMs: r.roundTripMs, heldMs: r.heldMs ?? null, raw: r.raw ?? r.clientError ?? null });
}
await appendFile(out, JSON.stringify({ phase: 'summary', ...summary }) + '\n');
console.log(JSON.stringify(summary, null, 1));
