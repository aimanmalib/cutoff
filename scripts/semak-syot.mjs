// The shot list of the judge video (PELAN J3). Source video/shots.json; every app text in it is read from locales/en.json.
//   node scripts/semak-syot.mjs            write video/SHOTS.md
//   node scripts/semak-syot.mjs --semak    exit 1 when video/SHOTS.md is stale
//   node scripts/semak-syot.mjs <folder>   check delivered captures: every file, its size, and the note beside them
//   node scripts/semak-syot.mjs --final    exit 1 while a stand-in picture (video/drafts.json) is still in video/assets
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const json = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const NOTE = 'catatan.txt';
const PNG = '89504e470d0a1a0a';

/** The exact words a capture must show. Throws when a text was renamed or a value is missing. */
export function wordsOf(item, strings) {
  if (item.text) return item.text;
  const found = item.key.split('.').reduce((o, k) => o?.[k], strings);
  if (typeof found !== 'string') throw new Error(`locales/en.json has no text ${item.key}`);
  const words = found.replace(/\{(\w+)\}/g, (m, k) => item.with?.[k] ?? m);
  if (/\{\w+\}/.test(words)) throw new Error(`${item.key} needs a value: ${words}`);
  return words;
}

export function shotsDoc(list, strings) {
  const total = list.scenes.reduce((n, s) => n + s.seconds, 0);
  const { width, height } = list.size;
  const scenes = list.scenes.map((s) => `| ${s.id} | ${s.seconds} | ${s.shows} | ${list.shots.filter((x) => x.scene === s.id).map((x) => `\`${x.file}\``).join(', ') || 'drawn'} |`);
  const shots = list.shots.map((s) =>
    [`### \`${s.file}\``, '', `Open: ${s.open}. Browser zoom ${s.zoom} %.`, '', ...s.steps.map((t, i) => `${i + 1}. ${t}`), '', `Must be readable: ${s.visible.map((v) => `«${wordsOf(v, strings)}»`).join(' · ')}`, ''].join('\n'),
  );
  return `# Video shots

<!-- Written by scripts/semak-syot.mjs from video/shots.json. Do not edit by hand. -->

Every product picture in the final video is a capture of Cutoff inside Jira, on \`${list.site}\`, with the sample data loaded.

## Running order (${total} s)

| Scene | Seconds | What it shows | Captures |
|---|---|---|---|
${scenes.join('\n')}

## Rules for every capture

- PNG, the whole page area, exactly ${width} × ${height} pixels. Set the browser zoom given for the shot, so that the text is sharp.
- Collapse the Jira sidebar first: it names other apps. No open notification, menu or tooltip, except the one a shot asks for. Theme: light, except where a shot says dark.
- On a work item, open the Cutoff panel with the app button under the title and wait until the decision shows.
- Never edit a picture. If the screen says something else than the words below, capture it as it is and write down what it says.
- Beside the pictures, \`${NOTE}\` has one line per file: file name, UTC time, what the screen showed. No e-mail address.

## Captures

${shots.join('\n')}`;
}

/** Problems with the delivered folder, in words; empty = ready for the video. */
export function problemsIn(folder, list) {
  const out = [];
  const note = existsSync(join(folder, NOTE)) ? readFileSync(join(folder, NOTE), 'utf8') : null;
  if (note === null) out.push(`${NOTE} is missing`);
  else if (/[\w.+-]+@[\w-]+\.\w+/.test(note)) out.push(`${NOTE} holds an e-mail address`);
  for (const { file } of list.shots) {
    if (note !== null && !note.includes(file)) out.push(`${NOTE} has no line for ${file}`);
    if (!existsSync(join(folder, file))) {
      out.push(`${file} is missing`);
      continue;
    }
    const head = readFileSync(join(folder, file)).subarray(0, 24);
    if (head.length < 24 || head.subarray(0, 8).toString('hex') !== PNG) out.push(`${file} is not a PNG`);
    else if (head.readUInt32BE(16) !== list.size.width || head.readUInt32BE(20) !== list.size.height) out.push(`${file} is ${head.readUInt32BE(16)} × ${head.readUInt32BE(20)}, not ${list.size.width} × ${list.size.height}`);
  }
  return out;
}

/** Shots whose picture is still the stand-in drawn by tests/pakej/draf-syot.spec.ts (video/drafts.json: file → sha256). */
export function draftsIn(folder, drafts) {
  return Object.entries(drafts)
    .filter(([file, sha]) => existsSync(join(folder, file)) && createHash('sha256').update(readFileSync(join(folder, file))).digest('hex') === sha)
    .map(([file]) => file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [arg] = process.argv.slice(2);
  const list = json('video/shots.json');
  const target = new URL('video/SHOTS.md', root);
  if (arg === '--final') {
    const drafts = draftsIn(fileURLToPath(new URL('video/assets', root)), json('video/drafts.json'));
    console.log(drafts.length ? `not final, still a stand-in: ${drafts.join(', ')}` : 'every picture is a delivered capture');
    process.exitCode = drafts.length ? 1 : 0;
  } else if (arg && arg !== '--semak') {
    const problems = problemsIn(arg, list);
    console.log(problems.join('\n') || `${list.shots.length} captures ready`);
    process.exitCode = problems.length ? 1 : 0;
  } else {
    const doc = shotsDoc(list, json('locales/en.json'));
    if (!arg) writeFileSync(target, doc);
    else if (!existsSync(target) || readFileSync(target, 'utf8') !== doc) {
      console.error('video/SHOTS.md is stale: run node scripts/semak-syot.mjs');
      process.exitCode = 1;
    }
  }
}
