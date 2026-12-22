// The last check before Submit (PELAN N12a) on fixtures: an Unlisted video, a stale install, a dead link or a rejected
// preview token keeps rc ≠ 0; only a run where every line passes returns 0. No network, no host paths.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ghPrivate,
  githubRepo,
  installStatus,
  mapLimited,
  semak,
  urlsIn,
  videoProof,
  youtubeId,
  type Config,
  type Deps,
} from '../scripts/semak-akhir.mjs';

const fixture = (f: string) => readFileSync(new URL(`fixtures/semak-akhir/${f}`, import.meta.url), 'utf8');
const cfg = JSON.parse(readFileSync(new URL('../config/semak-akhir.json', import.meta.url), 'utf8')) as Config;
const SITES = cfg.forge.sites;
const ID = 'Fx1Demo0001';

/** A world where everything passes; each test breaks one thing. Paths are the config's own, so no host folder is read. */
function world(over: Partial<{ files: Record<string, string | null>; status: Record<string, number>; granted: boolean; forge: string; now: Date; ghPrivate: boolean }> = {}) {
  const at = (p: string) => p.replace(/^.*\/(\w+)\/(docs|site|manifest)/, '$1/$2');
  const files: Record<string, string | null> = {
    hantar: JSON.stringify({ url: [{ url: 'https://demo.example/demo/' }], youtube: [`https://youtu.be/${ID}`], teks: [{ fail: '~/cutoff/docs/SUBMISSION.md' }] }),
    'cutoff/docs/SUBMISSION.md': `## Links\nSite: https://demo.example. Repo https://github.com/o/r/blob/main/a.md and https://www.youtube.com/watch?v=${ID}.`,
    'cutoff/site/kit.config.json': JSON.stringify({ url: 'https://demo.example', site: { publicAt: '2026-12-21T20:00:00Z', previewParam: 'preview' } }),
    'cutoff/site/deploy/preview.token': 'x'.repeat(40),
    'cutoff/manifest.yml': 'app: {}',
    video: fixture('watch-public.txt'),
    ...over.files,
  };
  const calls: { url: string; preview: boolean }[] = [];
  const deps: Deps = {
    read(p) {
      if (p.endsWith(cfg.hantar)) return files.hantar ?? null;
      if (p.includes(`${cfg.buktiVideo}/`)) return p.endsWith(`${ID}.txt`) ? (files.video ?? null) : null;
      return files[at(p)] ?? null;
    },
    async fetchUrl(url, preview) {
      calls.push({ url, preview: preview !== null });
      return { status: over.status?.[url] ?? 200, granted: preview !== null && (over.granted ?? true) };
    },
    forgeList: () => ({ code: 0, out: over.forge ?? fixture('install-list.txt') }),
    ghPrivate: () => over.ghPrivate ?? false,
    now: over.now ?? new Date('2026-12-20T00:00:00Z'),
  };
  return { deps, calls };
}

const failed = (rows: { status: string; jenis: string }[]) => rows.filter((r) => r.status === 'GAGAL').map((r) => r.jenis);

describe('semak-akhir pieces', () => {
  it('finds each URL once without sentence punctuation', () => {
    expect(urlsIn('See https://a.example/x. Then (https://b.example/y), https://a.example/x again.')).toEqual([
      'https://a.example/x',
      'https://b.example/y',
    ]);
  });
  it('reads the YouTube id from every link shape and nothing else', () => {
    for (const u of [`https://youtu.be/${ID}`, `https://www.youtube.com/watch?v=${ID}&t=3`, `https://youtube.com/embed/${ID}`, `https://m.youtube.com/shorts/${ID}`])
      expect(youtubeId(u)).toBe(ID);
    expect(youtubeId('https://example.com/watch?v=abc')).toBeNull();
    expect(githubRepo('https://github.com/o/r.git')).toBe('o/r');
  });
  it('a watch page proves Public only with its own id and "isUnlisted":false', () => {
    expect(videoProof(ID, fixture('watch-public.txt')).status).toBe('LULUS');
    expect(videoProof(ID, fixture('watch-unlisted.txt'))).toEqual({ status: 'GAGAL', butir: expect.stringContaining('masih Unlisted') });
    expect(videoProof('Other000001', fixture('watch-public.txt')).status).toBe('GAGAL');
    expect(videoProof(ID, `{"videoId":"${ID}"}`).status).toBe('GAGAL');
    expect(videoProof(ID, null).status).toBe('GAGAL');
  });
  it('reads the install table per site for the env only', () => {
    expect(installStatus(fixture('install-list.txt'), 'production', SITES).map((s) => s.status)).toEqual(SITES.map(() => 'LULUS'));
    const stale = fixture('install-list.txt').replace(/(sasateguh-dev[^\n]*?)Up-to-date/, '$1Outdated  ');
    expect(installStatus(stale, 'production', SITES).find((s) => s.site.startsWith('sasateguh-dev'))?.butir).toContain('Outdated');
    expect(installStatus(fixture('install-list.txt'), 'staging', SITES).every((s) => s.status === 'GAGAL')).toBe(true);
  });
});

describe('semak-akhir run', () => {
  it('everything good → rc 0, the site read with its preview token before publicAt', async () => {
    const { deps, calls } = world();
    const { rows, rc } = await semak(cfg, deps);
    expect(failed(rows)).toEqual([]);
    expect(rc).toBe(0);
    expect(rows.map((r) => r.jenis)).toEqual(expect.arrayContaining(['pratonton', 'http', 'video', 'forge']));
    expect(calls.filter((c) => c.url.startsWith('https://demo.example')).every((c) => c.preview)).toBe(true);
    expect(rows.filter((r) => r.jenis === 'hantaran').map((r) => r.status)).toEqual(['LANGKAU', 'LANGKAU']);
    // Links are read several at a time: never more than the limit, and the rows keep the order of the links.
    let now = 0;
    let most = 0;
    const out = await mapLimited([4, 3, 2, 1, 0], 2, async (n) => {
      most = Math.max(most, ++now);
      for (let i = 0; i < n; i++) await Promise.resolve();
      now--;
      return n;
    });
    expect(out).toEqual([4, 3, 2, 1, 0]);
    expect(most).toBe(2);
  });
  it('an Unlisted video → rc ≠ 0', async () => {
    const { rows, rc } = await semak(cfg, world({ files: { video: fixture('watch-unlisted.txt') } }).deps);
    expect(rc).not.toBe(0);
    expect(failed(rows)).toEqual(['video']);
  });
  it('no saved watch page → rc ≠ 0', async () => {
    expect((await semak(cfg, world({ files: { video: null } }).deps)).rc).not.toBe(0);
  });
  it('a stale install or a dead link → rc ≠ 0', async () => {
    const stale = fixture('install-list.txt')
      .split('\n')
      .map((l) => (l.includes('production') && l.includes('one-atlas-asus') ? l.replace('Up-to-date', 'Outdated  ') : l))
      .join('\n');
    expect(failed((await semak(cfg, world({ forge: stale }).deps)).rows)).toEqual(['forge']);
    expect(failed((await semak(cfg, world({ status: { 'https://demo.example/demo/': 404 } }).deps)).rows)).toEqual(['http']);
  });
  it('a rejected preview token → rc ≠ 0; after publicAt no token is used', async () => {
    expect(failed((await semak(cfg, world({ granted: false }).deps)).rows)).toEqual(['pratonton']);
    const after = world({ now: new Date('2026-12-22T00:00:00Z') });
    const { rows, rc } = await semak(cfg, after.deps);
    expect(rc).toBe(0);
    expect(after.calls.some((c) => c.preview)).toBe(false);
    expect(rows.some((r) => r.jenis === 'pratonton')).toBe(false);
  });
  it('a Forge CLI that no installed node can run → GAGAL that names the version needed', async () => {
    const { deps } = world();
    const { rows, rc } = await semak(cfg, { ...deps, forgeList: () => ({ code: 1, out: '', sebab: 'needs ^22.23.4' }) });
    expect(rc).toBe(1);
    expect(rows.filter((r) => r.jenis === 'forge').map((r) => r.butir)).toEqual(['needs ^22.23.4']);
  });
  it('a private GitHub repo fails, or waits with --sebelum-awam', async () => {
    const status = { 'https://github.com/o/r/blob/main/a.md': 404 };
    expect((await semak(cfg, world({ status, ghPrivate: true }).deps)).rc).toBe(1);
    const { rows, rc } = await semak(cfg, world({ status, ghPrivate: true }).deps, { sebelumAwam: true });
    expect(rc).toBe(0);
    expect(rows.find((r) => r.status === 'TUNGGU')?.butir).toContain('o/r');
  });
  it('asks gh once per repo, and waits for its answer', async () => {
    const links = ['o/r/blob/main/a.md', 'o/r/blob/main/b.md', 'o/r', 'o/other'].map((p) => `https://github.com/${p}`);
    const { deps } = world({ files: { 'cutoff/docs/SUBMISSION.md': links.join('\n') }, status: Object.fromEntries(links.map((u) => [u, 404])) });
    const asked: string[] = [];
    const ask = async (r: string) => {
      asked.push(r);
      await new Promise((done) => setTimeout(done, 5));
      return true;
    };
    const { rows, rc } = await semak(cfg, { ...deps, ghPrivate: ask }, { sebelumAwam: true });
    expect(asked.sort()).toEqual(['o/other', 'o/r']);
    expect(rows.filter((r) => r.status === 'TUNGGU')).toHaveLength(links.length);
    expect(rc).toBe(0);
  });
  // 22 Dec: a synchronous gh call froze the event loop for seconds, so links loading beside it timed out as GAGAL.
  it('a slow gh does not stop the other links', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'cutoff-gh-'));
    try {
      const gh = path.join(dir, 'gh');
      writeFileSync(gh, '#!/bin/sh\nsleep 0.3\necho true\n', { mode: 0o755 });
      let answered = false;
      const answer = Promise.resolve(ghPrivate('o/r', cfg.gh, gh)).then((v) => {
        answered = true;
        return v;
      });
      await new Promise((done) => setTimeout(done, 1));
      expect(answered).toBe(false);
      expect(await answer).toBe(true);
      writeFileSync(gh, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
      expect(await ghPrivate('o/r', cfg.gh, gh)).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// The switch check (W1h, queued for site.publicAt) found /stage on 21 Dec: the page was removed on 13 Dec, so the queued
// run would have warned about a good public site. Its pages now come from the deploy's ALIVE_PATHS; each one must exist.
describe('switch check after site.publicAt', () => {
  const script = new URL('../scripts/semak-selepas-suis.sh', import.meta.url);
  it('checks only pages the site has, taken from the deploy list', () => {
    const text = readFileSync(script, 'utf8');
    expect(text).toContain('ALIVE_PATHS');
    const pages = execFileSync('bash', [script.pathname, '--senarai'], { encoding: 'utf8' }).trim().split('\n');
    expect(pages[0]).toBe('/');
    expect(pages.length).toBeGreaterThan(1);
    for (const p of pages.slice(1)) {
      expect(existsSync(new URL(`../site/app/(site)${p}/page.tsx`, import.meta.url)), p).toBe(true);
    }
  });
});
