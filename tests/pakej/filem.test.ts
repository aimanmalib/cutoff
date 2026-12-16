// The film (video/filem.json, skrip.json, index.tmpl) follows the running order of video/shots.json (PELAN J3b): change a
// scene in one place only and this fails before an hour of rendering does.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { draftsIn, type ShotList } from '../../scripts/semak-syot.mjs';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const list = JSON.parse(read('video/shots.json')) as ShotList;
const film = JSON.parse(read('video/filem.json')) as { tempoh: number; suara: { id: string; mula: number }[] };
const script = JSON.parse(read('video/skrip.json')) as { baris: { id: string; sari: string; baca?: string }[] };
const tmpl = read('video/index.tmpl');
const block = <T>(id: string) => JSON.parse(new RegExp(`id="${id}">([^<]+)<`).exec(tmpl)![1]!) as T;

let start = 0;
const scenes = list.scenes.map((s) => ({ ...s, start: (start += s.seconds) - s.seconds }));
const sceneOf = (file: string) => scenes.find((s) => s.id === list.shots.find((x) => x.file === file)?.scene)!;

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
    const shown = [...tmpl.matchAll(/data-shot="([\w.-]+)"><img src="assets\/([\w.-]+)"/g)];
    expect(shown.map((m) => m[1]).sort()).toEqual(list.shots.map((s) => s.file).sort());
    for (const m of shown) expect(m[2]).toBe(m[1]);
    const camera = block<Record<string, { at: number; x: number; y: number; z: number }[]>>('camera');
    expect(Object.keys(camera).sort()).toEqual(list.shots.map((s) => s.file).sort());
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
