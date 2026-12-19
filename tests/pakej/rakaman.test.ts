import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { clipProblems, clipsDoc, problemsIn, type ClipList, type Probe } from '../../scripts/semak-rakaman.mjs';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const list = read('video/clips.json') as ClipList;
const strings = read('locales/en.json');
const shots = read('video/shots.json') as { scenes: { id: string; seconds: number }[]; shots: { file: string; scene: string }[] };

const probe = (sec: number, over: Partial<NonNullable<Probe['streams']>[number]> = {}): Probe => ({
  streams: [{ codec_type: 'video', width: list.size.width, height: list.size.height, avg_frame_rate: '30/1', ...over }],
  format: { duration: String(sec) },
});
const fits = (c: ClipList['clips'][number]) => (c.seconds.min + c.seconds.max) / 2;

describe('clip list', () => {
  it('video/CLIPS.md is the document the list writes (run node scripts/semak-rakaman.mjs)', () => {
    expect(readFileSync(new URL('../../video/CLIPS.md', import.meta.url), 'utf8')).toBe(clipsDoc(list, strings, shots.scenes));
  });

  it('each clip replaces a still of its own scene, and fits inside that scene', () => {
    for (const c of list.clips) {
      const still = shots.shots.find((s) => s.file === c.replaces);
      expect(still?.scene, c.file).toBe(c.scene);
      const scene = shots.scenes.find((s) => s.id === c.scene)!;
      expect(c.seconds.min, c.file).toBeLessThanOrEqual(scene.seconds);
    }
  });

  it('the three clips together can meet the total', () => {
    const min = list.clips.reduce((n, c) => n + c.seconds.min, 0);
    const max = list.clips.reduce((n, c) => n + c.seconds.max, 0);
    expect(min).toBeLessThanOrEqual(list.total.max);
    expect(max).toBeGreaterThanOrEqual(list.total.min);
  });
});

describe('one clip', () => {
  const c = list.clips[0]!;
  it('a clip of the right size, rate and length has no problems', () => {
    expect(clipProblems(c.file, probe(fits(c)), c, list)).toEqual([]);
  });
  it('names a wrong size, frame rate and length', () => {
    expect(clipProblems(c.file, probe(c.seconds.max + 5, { width: 1280, height: 720, avg_frame_rate: '15/1' }), c, list)).toEqual([
      `${c.file} is 1280 × 720, not ${list.size.width} × ${list.size.height}`,
      `${c.file} runs at 15 frames a second, not ${list.fps.min}–${list.fps.max}`,
      `${c.file} lasts ${c.seconds.max + 5} s, not ${c.seconds.min}–${c.seconds.max} s`,
    ]);
  });
  it('a file without a video stream is one problem', () => {
    expect(clipProblems(c.file, { streams: [{ codec_type: 'audio' }] }, c, list)).toEqual([`${c.file} has 0 video streams, not 1`]);
  });
});

describe('delivered clips', () => {
  let folder = '';
  afterEach(() => rmSync(folder, { recursive: true, force: true }));
  const deliver = (note: string, skip: string[] = []) => {
    folder = mkdtempSync(join(tmpdir(), 'cutoff-clips-'));
    for (const c of list.clips) if (!skip.includes(c.file)) writeFileSync(join(folder, c.file), '');
    writeFileSync(join(folder, 'catatan.txt'), note);
  };
  const lines = list.clips.map((c) => `${c.file} 2026-12-19T10:00Z ok`).join('\n');
  const byLength = (path: string) => probe(fits(list.clips.find((c) => path.endsWith(c.file))!));

  it('a complete folder has no problems', () => {
    deliver(lines);
    expect(problemsIn(folder, list, byLength)).toEqual([]);
  });

  it('names a missing clip, a missing line and an e-mail address', () => {
    const [a] = list.clips.map((c) => c.file) as [string];
    deliver(`${lines.split('\n').slice(1).join('\n')}\nsigned in as someone@example.com`, [a]);
    expect(problemsIn(folder, list, byLength)).toEqual(['catatan.txt holds an e-mail address', `catatan.txt has no line for ${a}`, `${a} is missing`]);
  });

  it('clips that each fit but together are too short are one problem', () => {
    deliver(lines);
    const short = (path: string) => probe(list.clips.find((c) => path.endsWith(c.file))!.seconds.min);
    const min = list.clips.reduce((n, c) => n + c.seconds.min, 0);
    expect(problemsIn(folder, list, short)).toEqual(min < list.total.min ? [`the clips last ${min} s together, not ${list.total.min}–${list.total.max} s`] : []);
  });
});
