// The shot list of the final video asks for things the app really shows (PELAN J3): its texts come from locales/en.json,
// its decisions from the sample data, its plots from the sample files. A renamed button or a changed sample fails here,
// before anyone captures the wrong screen.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { problemsIn, shotsDoc, wordsOf, type ShotList } from '../../scripts/semak-syot.mjs';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const list = JSON.parse(read('video/shots.json')) as ShotList;
const strings = JSON.parse(read('locales/en.json')) as unknown;

describe('video/shots.json', () => {
  it('video/SHOTS.md is what the list says today', () => {
    expect(read('video/SHOTS.md')).toBe(shotsDoc(list, strings));
  });

  it('the scenes fit the length of the video, and every capture belongs to one', () => {
    const total = list.scenes.reduce((n, s) => n + s.seconds, 0);
    expect(total).toBeGreaterThanOrEqual(list.length.min);
    expect(total).toBeLessThanOrEqual(list.length.max);
    const ids = list.scenes.map((s) => s.id);
    for (const s of list.shots) expect(ids, s.file).toContain(s.scene);
    expect(new Set(list.shots.map((s) => s.file)).size).toBe(list.shots.length);
  });

  it('the product is on screen within 15 seconds', () => {
    const first = list.scenes.findIndex((s) => list.shots.some((x) => x.scene === s.id));
    expect(list.scenes.slice(0, first).reduce((n, s) => n + s.seconds, 0)).toBeLessThanOrEqual(15);
  });

  it('each shipment has the decision the sample gives it, and each plot named exists', () => {
    const raw = read('data/sample.json');
    const { shipments } = JSON.parse(raw) as { shipments: { decision: string }[] };
    for (const s of list.shots.filter((x) => x.shipment)) expect([s.file, shipments[Number(s.shipment!.split('-')[1]) - 1]?.decision]).toEqual([s.file, s.decision]);
    const plots = list.shots.flatMap((s) => [...JSON.stringify(s).matchAll(/\b[A-Z]{3}-\d{3}\b/g)].map((m) => m[0]));
    expect(plots.length).toBeGreaterThan(0);
    for (const p of plots) expect(raw).toContain(p);
  });

  it('a text the app no longer has, or a missing value, is an error', () => {
    expect(() => wordsOf({ key: 'panel.gone' }, strings)).toThrow('panel.gone');
    expect(() => wordsOf({ key: 'page.headline' }, strings)).toThrow('needs a value');
  });
});

describe('delivered captures', () => {
  let folder = '';
  afterEach(() => rmSync(folder, { recursive: true, force: true }));
  const png = (w: number, h: number) => {
    const b = Buffer.alloc(24);
    Buffer.from('89504e470d0a1a0a', 'hex').copy(b);
    b.writeUInt32BE(w, 16);
    b.writeUInt32BE(h, 20);
    return b;
  };
  const deliver = (note: string) => {
    folder = mkdtempSync(join(tmpdir(), 'cutoff-shots-'));
    for (const s of list.shots) writeFileSync(join(folder, s.file), png(list.size.width, list.size.height));
    writeFileSync(join(folder, 'catatan.txt'), note);
  };
  const lines = list.shots.map((s) => `${s.file} 2026-12-18T01:00Z ok`).join('\n');

  it('a complete folder has no problems', () => {
    deliver(lines);
    expect(problemsIn(folder, list)).toEqual([]);
  });

  it('names a missing file, a wrong size, a fake PNG, a missing line and an e-mail address', () => {
    deliver(`${lines.split('\n').slice(1).join('\n')}\nsigned in as someone@example.com`);
    const [a, b, c] = list.shots.map((s) => s.file) as [string, string, string];
    rmSync(join(folder, a));
    writeFileSync(join(folder, b), png(1280, 720));
    writeFileSync(join(folder, c), 'not a picture');
    expect(problemsIn(folder, list)).toEqual(['catatan.txt holds an e-mail address', `catatan.txt has no line for ${a}`, `${a} is missing`, `${b} is 1280 × 720, not 1920 × 1080`, `${c} is not a PNG`]);
  });
});
