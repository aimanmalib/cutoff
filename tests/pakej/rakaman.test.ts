import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { clipProblems, clipsDoc, cutArgs, cutEnd, cutLength, problemsIn, type ClipList, type Probe } from '../../scripts/semak-rakaman.mjs';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'));
const list = read('video/clips.json') as ClipList;
const strings = read('locales/en.json');
const shots = read('video/shots.json') as { scenes: { id: string; seconds: number }[]; shots: { file: string; scene: string }[] };

const probe = (sec: number, over: Partial<NonNullable<Probe['streams']>[number]> = {}): Probe => ({
  streams: [{ codec_type: 'video', width: list.size.width, height: list.size.height, avg_frame_rate: '30/1', ...over }],
  format: { duration: String(sec) },
});
const fits = (c: ClipList['clips'][number]) => (c.cut ? cutEnd({ ...c, cut: c.cut }) : (c.seconds.min + c.seconds.max) / 2);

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

describe('cuts (N5b)', () => {
  const cut = list.clips.map((c) => ({ ...c, cut: c.cut! }));
  it('every clip has a cut whose length the film can hold', () => {
    for (const c of cut) {
      expect(c.cut.parts.length, c.file).toBeGreaterThan(0);
      const scene = shots.scenes.find((s) => s.id === c.scene)!;
      expect(cutLength(c), c.file).toBeLessThanOrEqual(scene.seconds);
      for (const p of c.cut.parts) expect(p.hold ?? 0, c.file).toBeGreaterThanOrEqual(0);
    }
    const total = cut.reduce((n, c) => n + cutLength(c), 0);
    expect(total).toBeGreaterThanOrEqual(list.total.min);
    expect(total).toBeLessThanOrEqual(list.total.max);
  });
  it('a longer recording is fine when it reaches the end of the cut; a shorter one is named', () => {
    const c = cut[1]!;
    expect(clipProblems(c.file, probe(cutEnd(c) + 3), c, list)).toEqual([]);
    expect(clipProblems(c.file, probe(cutEnd(c) - 1), c, list)).toEqual([`${c.file} lasts ${cutEnd(c) - 1} s, the cut reads up to ${cutEnd(c)} s`]);
  });
  it('ffmpeg trims each part, holds its last frame, joins them silent at the film size', () => {
    const c = { ...cut[0]!, cut: { at: 0, parts: [{ from: 1, to: 3, hold: 0.5 }, { from: 7, to: 8 }] } };
    const args = cutArgs('in.mp4', 'out.mp4', c, list);
    const graph = args[args.indexOf('-filter_complex') + 1]!;
    expect(graph).toBe(
      '[0:v]trim=start=1:end=3,setpts=PTS-STARTPTS,fps=30,tpad=stop_mode=clone:stop_duration=0.5[p0];' +
        '[0:v]trim=start=7:end=8,setpts=PTS-STARTPTS,fps=30,tpad=stop_mode=clone:stop_duration=0[p1];' +
        `[p0][p1]concat=n=2:v=1:a=0,scale=${list.size.width}:${list.size.height},format=yuv420p[v]`,
    );
    expect(args).toContain('-an');
    expect(args.slice(-3)).toEqual(['-t', '3.5', 'out.mp4']);
  });
});

describe('one clip', () => {
  const c = { ...list.clips[0]!, cut: undefined };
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
    const uncut = { ...list, clips: list.clips.map((c) => ({ ...c, cut: undefined })) };
    const short = (path: string) => probe(list.clips.find((c) => path.endsWith(c.file))!.seconds.min);
    const min = list.clips.reduce((n, c) => n + c.seconds.min, 0);
    expect(problemsIn(folder, uncut, short)).toEqual(min < list.total.min ? [`the clips last ${min} s together, not ${list.total.min}–${list.total.max} s`] : []);
  });
});
