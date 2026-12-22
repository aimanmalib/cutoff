#!/usr/bin/env node
// semak-akhir.mjs — the last check before Submit (PELAN N12a). For every submission of the entry (a repo whose folder
// hantar.json names), one line per check:
//   (1) every URL in the repo's docs/SUBMISSION.md, plus hantar.json url[] / youtube[] / demo, answers HTTP 200
//       (a demo site before its publicAt is read with its preview token from the 0600 file; the token is never printed);
//   (2) every YouTube id among those URLs has a saved watch-page source bukti/video-awam/<id>.txt with "isUnlisted":false
//       (oEmbed 200 and a watch page read from this host do not tell Unlisted from Public);
//   (3) `forge install list -e production` shows every configured site Up-to-date.
// rc 0 only when nothing failed. Values: config/semak-akhir.json.
//   node scripts/semak-akhir.mjs [--sebelum-awam]
//   --sebelum-awam: a GitHub link to a repo that is still private is TUNGGU (the repo opens at hantar.awam), not GAGAL.
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { forgeNodeBin } from './node-forge.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const tilde = (p) => (p.startsWith('~/') ? path.join(homedir(), p.slice(2)) : p);

/** Every http(s) URL in a text, once, without trailing punctuation that belongs to the sentence. */
export function urlsIn(text) {
  const found = text.match(/https?:\/\/[^\s<>"'`()[\]]+/g) ?? [];
  return [...new Set(found.map((u) => u.replace(/[.,;:!?*_]+$/, '')))];
}

/** The video id of a YouTube link, or null. */
export function youtubeId(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
  if (host !== 'youtube.com') return null;
  if (u.pathname === '/watch') return u.searchParams.get('v');
  const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
  return m ? m[1] : null;
}

/** owner/repo of a github.com link, or null. */
export function githubRepo(url) {
  const m = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/#?]+)/);
  return m ? `${m[1]}/${m[2].replace(/\.git$/, '')}` : null;
}

/** A saved watch-page source proves the video is visible to everyone only with its own id and "isUnlisted":false. */
export function videoProof(id, content) {
  if (content === null) return { status: 'GAGAL', butir: 'tiada bukti keterlihatan (sumber halaman tonton belum disimpan)' };
  if (!content.includes(id)) return { status: 'GAGAL', butir: 'bukti tidak menyebut id video ini' };
  if (/"isUnlisted"\s*:\s*true/.test(content)) return { status: 'GAGAL', butir: 'video masih Unlisted ("isUnlisted":true)' };
  if (/"isPrivate"\s*:\s*true/.test(content)) return { status: 'GAGAL', butir: 'video Private ("isPrivate":true)' };
  if (!/"isUnlisted"\s*:\s*false/.test(content)) return { status: 'GAGAL', butir: 'bukti tiada medan "isUnlisted":false' };
  return { status: 'LULUS', butir: '"isUnlisted":false' };
}

/** One result per site from the `forge install list` table: the site row for the env must say Up-to-date. */
export function installStatus(out, env, sites) {
  const rows = out
    .split('\n')
    .filter((l) => l.includes('│'))
    .map((l) => l.split('│').map((c) => c.trim()));
  return sites.map((site) => {
    const row = rows.find((c) => c[2] === env && c.some((x) => x.startsWith(`${site}:`)));
    if (!row) return { site, status: 'GAGAL', butir: `tiada pemasangan ${env}` };
    const state = row[row.length - 2] || row[row.length - 1];
    const version = row[row.length - 3];
    return state === 'Up-to-date'
      ? { site, status: 'LULUS', butir: `${env} v${version} Up-to-date` }
      : { site, status: 'GAGAL', butir: `${env} v${version} ${state}` };
  });
}

/** Repos whose folder hantar.json names anywhere: those are this entry's submissions. */
export function reposInHantar(hantar, repos) {
  const text = JSON.stringify(hantar);
  return repos.filter((r) => text.includes(`${r.folder}/`) || text.includes(`"${r.folder}"`));
}

/** Runs fn over items with at most `limit` in flight; results keep the order of items. */
export async function mapLimited(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

const short = (u) => (u.length > 90 ? `${u.slice(0, 87)}…` : u);

/**
 * All checks. deps (injected so tests run on fixtures): read(path) → string | null, fetchUrl(url, preview) →
 * { status, granted }, forgeList(folder) → { code, out, sebab? } (may be a promise; sebab names why it could not run), ghPrivate(ownerRepo) →
 * boolean | null (may be a promise; asked once per repo), now (Date).
 */
export async function semak(cfg, deps, opts = {}) {
  const rows = [];
  const add = (status, jenis, sasaran, butir) => rows.push({ status, jenis, sasaran, butir });
  const entri = tilde(cfg.entri);
  const hantarText = deps.read(path.join(entri, cfg.hantar));
  if (hantarText === null) {
    add('GAGAL', 'hantar', cfg.hantar, 'tiada fail hantar.json');
    return { rows, rc: 1 };
  }
  const hantar = JSON.parse(hantarText);
  const included = reposInHantar(hantar, cfg.repos);
  for (const r of cfg.repos) if (!included.includes(r)) add('LANGKAU', 'hantaran', r.nama, 'hantar.json tidak menamakan folder ini');

  // Which site belongs to which repo: its kit.config.json url, publicAt and preview parameter.
  const sites = new Map();
  for (const r of included) {
    const kitText = deps.read(path.join(tilde(r.folder), cfg.kit));
    if (kitText === null) continue;
    const kit = JSON.parse(kitText);
    if (!kit.url) continue;
    const s = kit.site ?? {};
    sites.set(new URL(kit.url).host, {
      token: deps.read(path.join(tilde(r.folder), cfg.previewToken))?.trim() || null,
      publicAt: s.publicAt ?? kit.publicAt ?? null,
      param: s.previewParam ?? 'preview',
    });
  }

  const urls = new Map(); // url → where it came from
  const note = (u, from) => urls.has(u) || urls.set(u, from);
  for (const r of included) {
    const md = deps.read(path.join(tilde(r.folder), cfg.submission));
    if (md === null) add('GAGAL', 'submission', r.nama, `tiada ${cfg.submission}`);
    else for (const u of urlsIn(md)) note(u, r.nama);
  }
  for (const u of hantar.url ?? []) note(typeof u === 'string' ? u : u.url, 'hantar.url');
  for (const u of hantar.youtube ?? []) note(u, 'hantar.youtube');
  if (hantar.demo?.url) note(hantar.demo.url, 'hantar.demo');

  // (1) HTTP 200. Before publicAt each site's token must open its root (paths that are always open grant no cookie).
  for (const [host, site] of sites) {
    if (!site.token || !site.publicAt || deps.now >= new Date(site.publicAt)) continue;
    let res;
    try {
      res = await deps.fetchUrl(`https://${host}/`, { token: site.token, param: site.param });
    } catch (e) {
      res = { status: 0, granted: false, error: e.message };
    }
    if (res.status === 200 && res.granted) add('LULUS', 'pratonton', host, 'token diterima (kuki diberi)');
    else add('GAGAL', 'pratonton', host, res.error ?? `token tidak diterima (HTTP ${res.status}, kuki ${res.granted ? 'ada' : 'tiada'})`);
  }
  const asked = new Map(); // owner/repo → the one answer every link to that repo waits for
  const isPrivate = (gh) => {
    if (!asked.has(gh)) asked.set(gh, deps.ghPrivate(gh));
    return asked.get(gh);
  };
  const checkUrl = async ([u, from]) => {
    const row = (status, butir) => ({ status, jenis: 'http', sasaran: short(u), butir: `${from}: ${butir}` });
    let host = null;
    try {
      host = new URL(u).host;
    } catch {
      return row('GAGAL', 'URL tidak sah');
    }
    const site = sites.get(host);
    const before = site?.publicAt ? deps.now < new Date(site.publicAt) : false;
    const preview = site?.token && before ? { token: site.token, param: site.param } : null;
    let res;
    try {
      res = await deps.fetchUrl(u, preview);
    } catch (e) {
      return row('GAGAL', e.message);
    }
    const gh = githubRepo(u);
    if (res.status === 200) return row('LULUS', `200${preview ? ' (pratonton)' : ''}`);
    if (gh && (await isPrivate(gh)) === true)
      return row(opts.sebelumAwam ? 'TUNGGU' : 'GAGAL', `${res.status}, repo ${gh} masih private`);
    return row('GAGAL', `HTTP ${res.status}`);
  };
  // The forge listings take the longest and do not depend on the links, so both groups run at the same time.
  const withManifest = included.filter((r) => deps.read(path.join(tilde(r.folder), 'manifest.yml')) !== null);
  const [urlRows, forgeResults] = await Promise.all([
    mapLimited([...urls], cfg.http.serentak, checkUrl),
    mapLimited(withManifest, cfg.forge.serentak, async (r) => deps.forgeList(tilde(r.folder))),
  ]);
  rows.push(...urlRows);

  // (2) Video visible to everyone.
  const ids = [...new Set([...urls.keys()].map(youtubeId).filter(Boolean))];
  for (const id of ids) {
    const p = videoProof(id, deps.read(path.join(entri, cfg.buktiVideo, `${id}.txt`)));
    add(p.status, 'video', id, p.butir);
  }

  // (3) Production installs Up-to-date.
  for (const [i, r] of withManifest.entries()) {
    const { code, out, sebab } = forgeResults[i];
    if (code !== 0) {
      add('GAGAL', 'forge', r.nama, sebab ?? `forge install list rc ${code}`);
      continue;
    }
    for (const s of installStatus(out, cfg.forge.env, cfg.forge.sites)) add(s.status, 'forge', `${r.nama} ${s.site}`, s.butir);
  }

  const rc = rows.some((r) => r.status === 'GAGAL') ? 1 : 0;
  return { rows, rc };
}

export const formatRow = (r) => `${r.status.padEnd(7)} ${r.jenis.padEnd(10)} ${r.sasaran} — ${r.butir}`;

// ---- live dependencies (host only) ----

function readOrNull(p) {
  try {
    return readFileSync(p, 'utf8');
  } catch {
    return null;
  }
}

/** GET with manual redirects and a cookie jar; with a preview the first request carries the token as a query parameter. */
async function fetchUrl(url, preview, http) {
  const jar = new Map();
  let next = new URL(url);
  if (preview) next.searchParams.set(preview.param, preview.token);
  let granted = false;
  for (let hop = 0; hop <= http.lompatMaks; hop++) {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    const res = await fetch(next, {
      redirect: 'manual',
      headers: { 'user-agent': 'Mozilla/5.0 (cutoff-semak-akhir)', ...(cookie ? { cookie } : {}) },
      signal: AbortSignal.timeout(http.masaMaksS * 1000),
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
      if (preview && hop === 0) granted = true;
    }
    await res.body?.cancel();
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      next = new URL(loc, next);
      continue;
    }
    return { status: res.status, granted };
  }
  return { status: 0, granted };
}

function forgeEnv(file) {
  const env = { ...process.env };
  if (env.FORGE_EMAIL && env.FORGE_API_TOKEN) return env;
  for (const line of (readOrNull(tilde(file)) ?? '').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}

function forgeList(folder, forge) {
  const local = path.join(folder, 'node_modules/.bin/forge');
  const [cmd, args] = existsSync(local) ? [local, []] : ['npx', ['forge']];
  const env = forgeEnv(forge.kelayakan);
  try {
    env.PATH = `${forgeNodeBin(folder)}${path.delimiter}${env.PATH ?? ''}`;
  } catch (e) {
    return { code: 1, out: '', sebab: e.message };
  }
  return new Promise((resolve) => {
    const opts = { cwd: folder, env, encoding: 'utf8', timeout: forge.masaMaksS * 1000 };
    execFile(cmd, [...args, 'install', 'list', '-e', forge.env], opts, (err, stdout) =>
      resolve({ code: err ? (Number.isInteger(err.code) ? err.code : 1) : 0, out: `${stdout ?? ''}` }),
    ).stdin?.end();
  });
}

/** Is the repo private? null when gh cannot say. Never blocks: other links are being timed while gh runs. */
export function ghPrivate(ownerRepo, gh, cmd = 'gh') {
  return new Promise((resolve) => {
    const opts = { encoding: 'utf8', timeout: gh.masaMaksS * 1000 };
    execFile(cmd, ['api', `repos/${ownerRepo}`, '--jq', '.private'], opts, (err, stdout) =>
      resolve(err ? null : stdout.trim() === 'true'),
    ).stdin?.end();
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cfg = JSON.parse(readFileSync(path.join(root, 'config/semak-akhir.json'), 'utf8'));
  const { rows, rc } = await semak(
    cfg,
    {
      read: readOrNull,
      fetchUrl: (u, p) => fetchUrl(u, p, cfg.http),
      forgeList: (f) => forgeList(f, cfg.forge),
      ghPrivate: (r) => ghPrivate(r, cfg.gh),
      now: new Date(),
    },
    { sebelumAwam: process.argv.includes('--sebelum-awam') },
  );
  for (const r of rows) console.log(formatRow(r));
  const count = (s) => rows.filter((r) => r.status === s).length;
  console.log(`rc ${rc}: LULUS ${count('LULUS')} · GAGAL ${count('GAGAL')} · TUNGGU ${count('TUNGGU')} · LANGKAU ${count('LANGKAU')}`);
  process.exit(rc);
}
