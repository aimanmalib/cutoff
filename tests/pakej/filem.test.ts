// The film (video/filem.json, skrip.json, index.tmpl) follows the running order of video/shots.json (PELAN J3b): change a
// scene in one place only and this fails before an hour of rendering does.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decode } from 'fast-png';
import { describe, expect, it } from 'vitest';
import { draftsIn, type ShotList } from '../../scripts/semak-syot.mjs';
import { cutLength, type ClipList } from '../../scripts/semak-rakaman.mjs';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const list = JSON.parse(read('video/shots.json')) as ShotList;
const film = JSON.parse(read('video/filem.json')) as { tempoh: number; suara: { id: string; mula: number }[] };
const script = JSON.parse(read('video/skrip.json')) as { baris: { id: string; sari: string; baca?: string }[] };
const tmpl = read('video/index.tmpl');
const clips = (JSON.parse(read('video/clips.json')) as ClipList).clips;
// What the film shows: every capture of the shot list, except those a live clip replaces (PELAN N5b), plus those clips.
const shownFiles = [...list.shots.map((s) => s.file).filter((f) => !clips.some((c) => c.replaces === f)), ...clips.map((c) => c.file)].sort();
const block = <T>(id: string) => JSON.parse(new RegExp(`id="${id}">([^<]+)<`).exec(tmpl)![1]!) as T;

let start = 0;
const scenes = list.scenes.map((s) => ({ ...s, start: (start += s.seconds) - s.seconds }));
const sceneOf = (file: string) => scenes.find((s) => s.id === (list.shots.find((x) => x.file === file) ?? clips.find((x) => x.file === file))?.scene)!;

describe('the film', () => {
  it('has the scenes of the shot list, at the same seconds', () => {
    const drawn = [...tmpl.matchAll(/id="s-([\w-]+)" class="clip scene" data-start="(\d+)" data-duration="(\d+)"/g)].map((m) => [m[1], Number(m[2]), Number(m[3])]);
    expect(drawn).toEqual(scenes.map((s) => [s.id, s.start, s.seconds]));
    expect(film.tempoh).toBe(start);
  });

  it('starts one voice line inside each scene', () => {
    expect(film.suara.map((v) => v.id)).toEqual(scenes.map((s) => s.id));
    expect(script.baris.map((b) => b.id)).toEqual(scenes.map((s) => s.id));
    for (const [i, v] of film.suara.entries()) {
      expect(v.mula, v.id).toBeGreaterThanOrEqual(scenes[i]!.start);
      expect(v.mula, v.id).toBeLessThan(scenes[i]!.start + 2);
    }
  });

  it('shows every capture in its scene, with camera moves and clicks inside that scene', () => {
    const shown = [...tmpl.matchAll(/data-shot="([\w.-]+)"><(?:img|video id="[\w-]+" class="clip") src="assets\/([\w.-]+)"/g)];
    expect(shown.map((m) => m[1]).sort()).toEqual(shownFiles);
    for (const m of shown) expect(m[2]).toBe(m[1]);
    const camera = block<Record<string, { at: number; x: number; y: number; z: number }[]>>('camera');
    expect(Object.keys(camera).sort()).toEqual(shownFiles);
    const moves = [...Object.entries(camera), ...Object.entries(block<Record<string, { at: number }>>('clicks')).map(([f, c]) => [f, [c]] as const)];
    for (const [file, keys] of moves) {
      const { start: from, seconds } = sceneOf(file);
      for (const k of keys) {
        expect(k.at, file).toBeGreaterThanOrEqual(from);
        expect(k.at, file).toBeLessThan(from + seconds);
      }
      for (const k of camera[file]!) expect(k.z, `${file} never shrinks below the frame`).toBeGreaterThanOrEqual(1);
    }
  });

  it('lets each camera move finish before the next, and presses each click on a button the camera is showing', () => {
    const move = Number(/MOVE = ([\d.]+)/.exec(tmpl)![1]);
    const camera = block<Record<string, { at: number; x: number; y: number; z: number }[]>>('camera');
    for (const [file, keys] of Object.entries(camera))
      for (const [i, k] of keys.entries()) if (i > 0) expect(k.at - keys[i - 1]!.at, file).toBeGreaterThanOrEqual(move);
    // The part of the picture in the frame: the same clamp as the timeline in index.tmpl, in fractions of the picture.
    const view = (k: { x: number; y: number; z: number }) => {
      const edge = (v: number) => -Math.min(0, Math.max(1 - k.z, 0.5 - v * k.z)) / k.z;
      return { x: [edge(k.x), edge(k.x) + 1 / k.z], y: [edge(k.y), edge(k.y) + 1 / k.z] };
    };
    for (const [file, c] of Object.entries(block<Record<string, { at: number; x: number; y: number }>>('clicks'))) {
      const keys = camera[file]!.filter((k) => k.at <= c.at);
      const k = keys[keys.length - 1]!;
      expect(c.at - k.at, `${file}: the camera has stopped`).toBeGreaterThanOrEqual(move);
      const v = view(k);
      expect(c.x, file).toBeGreaterThan(v.x[0]!);
      expect(c.x, file).toBeLessThan(v.x[1]!);
      expect(c.y, file).toBeGreaterThan(v.y[0]!);
      expect(c.y, file).toBeLessThan(v.y[1]!);
      // Jira's primary buttons are blue: most pixels round the pressed point must be.
      const png = decode(readFileSync(new URL(`../../video/assets/${file}`, import.meta.url)));
      const [px, py] = [Math.round(c.x * png.width), Math.round(c.y * png.height)];
      let blue = 0;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const at = ((py + dy) * png.width + px + dx) * png.channels;
          const [r, b] = [png.data[at]!, png.data[at + 2]!];
          if (b >= 180 && b - r >= 100) blue++;
        }
      expect(blue, `${file}: the click lands on the button`).toBeGreaterThan(49 / 2);
    }
  }, 60_000); // reads the capture PNGs: 5.9 s on the shared host at load 22 (17 Dec), so 5 s timed out

  it('plays each live clip, silent, for exactly the seconds the still it replaces was on screen', () => {
    const camera = block<Record<string, { at: number }[]>>('camera');
    for (const c of clips) {
      const cut = c.cut!;
      const tag = new RegExp(`<video id="[\\w-]+" class="clip" src="assets/${c.file.replace('.', '\\.')}" data-start="([\\d.]+)" data-duration="([\\d.]+)" data-track-index="\\d+" muted playsinline>`).exec(tmpl);
      expect(tag, c.file).not.toBeNull();
      expect(Number(tag![1]), c.file).toBe(cut.at);
      expect(Number(tag![2]), c.file).toBe(cutLength({ ...c, cut }));
      expect(camera[c.file]![0]!.at, `${c.file} starts with its scene`).toBe(sceneOf(c.file).start);
      expect(camera[c.replaces], `${c.replaces} is no longer in the film`).toBeUndefined();
      // the still came off when the next capture of the scene came up, or at the end of the scene
      const later = Object.entries(camera).filter(([f, k]) => f !== c.file && sceneOf(f) === sceneOf(c.file) && k[0]!.at > cut.at).map(([, k]) => k[0]!.at);
      expect(cut.at + cutLength({ ...c, cut }), c.file).toBeCloseTo(Math.min(sceneOf(c.file).start + sceneOf(c.file).seconds, ...later), 6);
      for (const p of cut.parts) expect(p.to, c.file).toBeGreaterThan(p.from);
    }
  });

  it('never says the claim the product may not make, and says what Cutoff does not do', () => {
    const words = [...script.baris.flatMap((b) => [b.sari, b.baca ?? '']), tmpl, read('video/filem.json')].join(' ');
    expect(words).not.toMatch(/\bcompliant\b/i);
    const limits = script.baris.find((b) => b.id === 'limits')!.sari;
    expect(limits).toMatch(/does not decide compliance/);
    expect(limits).toMatch(/synthetic/);
  });
});

describe('stand-in pictures', () => {
  it('covers every shot, and stops counting one when its capture replaces it', () => {
    const drafts = JSON.parse(read('video/drafts.json')) as Record<string, string>;
    expect(Object.keys(drafts).sort()).toEqual(list.shots.map((s) => s.file).sort());
    const folder = mkdtempSync(join(tmpdir(), 'cutoff-drafts-'));
    try {
      writeFileSync(join(folder, 'a.png'), 'stand-in');
      writeFileSync(join(folder, 'b.png'), 'capture');
      const sha = createHash('sha256').update('stand-in').digest('hex');
      expect(draftsIn(folder, { 'a.png': sha, 'b.png': sha, 'c.png': sha })).toEqual(['a.png']);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
