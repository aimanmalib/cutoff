// The live screen recordings of the judge video (PELAN N5). Source video/clips.json; every app text in it is read from locales/en.json.
//   node scripts/semak-rakaman.mjs            write video/CLIPS.md
//   node scripts/semak-rakaman.mjs --semak    exit 1 when video/CLIPS.md is stale
//   node scripts/semak-rakaman.mjs <folder>   check delivered clips with ffprobe: every file, its size, length, frame rate, and the note beside them
//   node scripts/semak-rakaman.mjs --potong <folder>   check, then cut each clip as its `cut` says into video/assets/<file> (N5b)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordsOf } from './semak-syot.mjs';

const root = new URL('../', import.meta.url);
const json = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const NOTE = 'catatan.txt';

/** Seconds of the film a clip fills once cut: every part plus the still frame held after it. */
export const cutLength = (clip) => Math.round(clip.cut.parts.reduce((n, p) => n + (p.to - p.from) + (p.hold ?? 0), 0) * 1000) / 1000;
/** Seconds of the recording the cut reads up to. */
export const cutEnd = (clip) => Math.max(...clip.cut.parts.map((p) => p.to));
const r1 = (n) => Math.round(n * 10) / 10;

/** ffmpeg arguments that cut `input` into `output`: each part trimmed, its last frame held, the parts joined; no sound. */
export function cutArgs(input, output, clip, list) {
  const fps = clip.cut.fps ?? 30;
  const parts = clip.cut.parts.map((p, i) => `[0:v]trim=start=${p.from}:end=${p.to},setpts=PTS-STARTPTS,fps=${fps},tpad=stop_mode=clone:stop_duration=${p.hold ?? 0}[p${i}]`);
  const join = `${clip.cut.parts.map((_, i) => `[p${i}]`).join('')}concat=n=${clip.cut.parts.length}:v=1:a=0,scale=${list.size.width}:${list.size.height},format=yuv420p[v]`;
  return ['-v', 'error', '-y', '-i', input, '-filter_complex', [...parts, join].join(';'), '-map', '[v]', '-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', '-t', String(cutLength(clip)), output];
}

export function clipsDoc(list, strings, scenes) {
  const { width, height } = list.size;
  const at = {};
  let t = 0;
  for (const s of scenes) {
    at[s.id] = [t, t + s.seconds];
    t += s.seconds;
  }
  const rows = list.clips.map((c) => {
    const [a, b] = at[c.scene] ?? (() => { throw new Error(`video/shots.json has no scene ${c.scene}`); })();
    return `| \`${c.file}\` | ${c.scene} (${a}–${b} s) | \`${c.replaces}\` | ${c.seconds.min}–${c.seconds.max} s |`;
  });
  const clips = list.clips.map((c) =>
    [`### \`${c.file}\``, '', `Open: ${c.open}. Browser zoom ${c.zoom} %.`, '', ...c.steps.map((s, i) => `${i + 1}. ${s}`), '', `Must be readable: ${c.visible.map((v) => `«${wordsOf(v, strings)}»`).join(' · ')}`, ''].join('\n'),
  );
  return `# Video clips

<!-- Written by scripts/semak-rakaman.mjs from video/clips.json. Do not edit by hand. -->

Three live screen recordings of Cutoff inside Jira, on \`${list.site}\`, replace three still captures of the judge video. The voice and the captions stay as they are; each clip is cut to the seconds of its scene.

| Clip | Scene in the film | Replaces | Length |
|---|---|---|---|
${rows.join('\n')}

## Rules for every clip

- MP4 with one video stream (a WebM recording converted with \`ffmpeg -i in.webm -c:v libx264 out.mp4\` is fine), exactly ${width} × ${height} pixels, ${list.fps.min}–${list.fps.max} frames a second, no sound. All clips together ${list.total.min}–${list.total.max} s.
- Collapse the Jira sidebar first: it names other apps. Theme: light. The mouse pointer must be visible and move at a calm pace.
- No notification, e-mail address or other app on screen. Never edit a clip; if the screen says something else than the words below, keep the clip and write down what it says.
- Write \`${NOTE}\` last: one line for each clip (file name, time in UTC, what the screen said), without any e-mail address.

${clips.join('\n')}`;
}

/** Problems with one clip, from its ffprobe JSON (`-show_streams -show_format`). */
export function clipProblems(file, probe, clip, list) {
  const video = (probe?.streams ?? []).filter((s) => s.codec_type === 'video');
  if (video.length !== 1) return [`${file} has ${video.length} video streams, not 1`];
  const out = [];
  const v = video[0];
  if (v.width !== list.size.width || v.height !== list.size.height) out.push(`${file} is ${v.width} × ${v.height}, not ${list.size.width} × ${list.size.height}`);
  const [n, d] = String(v.avg_frame_rate ?? '0/1').split('/').map(Number);
  const fps = d ? n / d : 0;
  if (!(fps >= list.fps.min && fps <= list.fps.max)) out.push(`${file} runs at ${Math.round(fps * 10) / 10} frames a second, not ${list.fps.min}–${list.fps.max}`);
  const sec = Number(probe.format?.duration ?? v.duration);
  // A clip the film cuts (`cut`) may run longer than asked: it only has to reach the end of the last part.
  if (clip.cut) {
    if (!(sec >= cutEnd(clip))) out.push(`${file} lasts ${r1(sec)} s, the cut reads up to ${cutEnd(clip)} s`);
  } else if (!(sec >= clip.seconds.min && sec <= clip.seconds.max)) out.push(`${file} lasts ${r1(sec)} s, not ${clip.seconds.min}–${clip.seconds.max} s`);
  return out;
}

/** Problems with a delivered folder; `probe(path)` returns ffprobe JSON. */
export function problemsIn(folder, list, probe) {
  const out = [];
  const notePath = join(folder, NOTE);
  if (!existsSync(notePath)) out.push(`${NOTE} is missing`);
  else {
    const note = readFileSync(notePath, 'utf8');
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(note)) out.push(`${NOTE} holds an e-mail address`);
    for (const c of list.clips) if (!note.includes(c.file)) out.push(`${NOTE} has no line for ${c.file}`);
  }
  let total = 0;
  for (const c of list.clips) {
    const path = join(folder, c.file);
    if (!existsSync(path)) {
      out.push(`${c.file} is missing`);
      continue;
    }
    const p = probe(path);
    total += c.cut ? cutLength(c) : Number(p?.format?.duration ?? 0);
    out.push(...clipProblems(c.file, p, c, list));
  }
  if (out.length === 0 && !(total >= list.total.min && total <= list.total.max)) out.push(`the clips last ${Math.round(total)} s together, not ${list.total.min}–${list.total.max} s`);
  return out;
}

const ffprobe = (path) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', path], { encoding: 'utf8' }));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = json('video/clips.json');
  const arg = process.argv[2];
  const doc = () => clipsDoc(list, json('locales/en.json'), json('video/shots.json').scenes);
  const target = new URL('video/CLIPS.md', root);
  if (arg === '--semak') {
    const stale = !existsSync(target) || readFileSync(target, 'utf8') !== doc();
    console.log(stale ? 'video/CLIPS.md is stale: run node scripts/semak-rakaman.mjs' : 'video/CLIPS.md is up to date');
    process.exit(stale ? 1 : 0);
  } else if (arg) {
    const folder = arg === '--potong' ? process.argv[3] : arg;
    if (!folder) throw new Error('usage: node scripts/semak-rakaman.mjs --potong <folder>');
    const problems = problemsIn(folder, list, ffprobe);
    for (const p of problems) console.log(`FAIL ${p}`);
    console.log(problems.length ? `${problems.length} problems` : `all ${list.clips.length} clips ok`);
    if (problems.length || arg !== '--potong') process.exit(problems.length ? 1 : 0);
    for (const c of list.clips) {
      const out = fileURLToPath(new URL(`video/assets/${c.file}`, root));
      execFileSync('ffmpeg', cutArgs(join(folder, c.file), out, c, list), { stdio: 'inherit' });
      const sec = Number(ffprobe(out).format?.duration);
      const ok = Math.abs(sec - cutLength(c)) <= 0.1;
      console.log(`${ok ? 'cut' : 'FAIL'} video/assets/${c.file}: ${r1(sec)} s (film ${c.cut.at}–${r1(c.cut.at + cutLength(c))} s)`);
      if (!ok) process.exit(1);
    }
  } else {
    writeFileSync(target, doc());
    console.log('wrote video/CLIPS.md');
  }
}
