// The judge deck and video records stay in step with what was generated (PELAN J1): a deck PDF edited or regenerated
// without its record, or a video record that never passed its own measurement, fails here instead of at submission.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decode } from 'fast-png';
import { describe, expect, it } from 'vitest';
import { crop, cutOne, cuts } from '../../scripts/potong-dek.mjs';

const root = new URL('../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root));
const json = <T>(p: string) => JSON.parse(read(p).toString('utf8')) as T;

describe('judge package records', () => {
  it('deck/JANA.json names the PDF in docs/ and its sha256 matches', () => {
    const jana = json<{ enjin: string; pdf: string; sha256_pdf: string; slaid: number }>('deck/JANA.json');
    expect(jana.enjin).toBe('pakej-juri');
    expect(jana.pdf).toBe('docs/deck.pdf');
    expect(createHash('sha256').update(read(jana.pdf)).digest('hex')).toBe(jana.sha256_pdf);
    expect(jana.slaid).toBeLessThanOrEqual(12);
  });

  it('deck slides take every picture from video/assets and every number from a listed source', () => {
    const k = json<{ sumber: string[]; slaid: { gambar?: string }[] }>('deck/kandungan.json');
    for (const s of k.sumber) expect(() => read(s), s).not.toThrow();
    for (const s of k.slaid.filter((x) => x.gambar)) expect(s.gambar).toMatch(/^\.\.\/video\/assets\/[\w-]+\.png$/);
  });

  it('every deck picture is cut from a real Jira capture in video/shots.json, and the cut matches its source today', () => {
    const shots = new Set(json<{ shots: { file: string }[] }>('video/shots.json').shots.map((s) => s.file));
    const list = cuts();
    const byName = new Map(list.map((c) => [c.ke, c]));
    for (const s of json<{ slaid: { gambar?: string }[] }>('deck/kandungan.json').slaid.filter((x) => x.gambar)) {
      const name = s.gambar!.replace('../video/assets/', '');
      expect(byName.has(name), `${name} is not a cut listed in deck/potong.json`).toBe(true);
    }
    for (const c of list) {
      expect(shots.has(c.dari), `${c.dari} is not a capture in video/shots.json`).toBe(true);
      const kept = decode(read(`video/assets/${c.ke}`));
      const fresh = cutOne(c);
      expect([kept.width, kept.height], c.ke).toEqual([c.w, c.h]);
      // A retaken capture changes the source pixels: run node scripts/potong-dek.mjs and regenerate the deck.
      expect(Buffer.from(kept.data.buffer).equals(Buffer.from(fresh.data.buffer)), `${c.ke} is stale`).toBe(true);
    }
  }, 60_000); // decodes full-size captures: 4 981 ms alone on the shared host (17 Dec), so 5 s timed out in the full suite

  it('every README product picture is cut from a real Jira capture and matches its source today', () => {
    const shots = new Set(json<{ shots: { file: string }[] }>('video/shots.json').shots.map((s) => s.file));
    const byName = new Map(cuts('readme').map((c) => [c.ke, c]));
    for (const p of ['README.md', 'README.ms.md']) {
      const pics = [...read(p).toString('utf8').matchAll(/src="docs\/readme\/([\w-]+\.png)"/g)].map((m) => m[1]!);
      // The logo is drawn, not captured; everything else shows the product in Jira.
      for (const name of pics.filter((n) => n !== 'logo.png')) {
        expect(byName.has(name), `${p}: ${name} is not a cut listed under readme in deck/potong.json`).toBe(true);
      }
    }
    for (const c of byName.values()) {
      expect(shots.has(c.dari), `${c.dari} is not a capture in video/shots.json`).toBe(true);
      const kept = decode(read(`docs/readme/${c.ke}`));
      const fresh = cutOne(c);
      expect([kept.width, kept.height], c.ke).toEqual([c.w, c.h]);
      expect(Buffer.from(kept.data.buffer).equals(Buffer.from(fresh.data.buffer)), `${c.ke} is stale`).toBe(true);
    }
  }, 60_000);

  it('the three answers on the site home page are real panels cut from Jira captures, current and light enough', () => {
    const captured = json<{ shots: { file: string; shipment?: string }[] }>('video/shots.json').shots;
    const shots = new Set(captured.map((s) => s.file));
    const byName = new Map(cuts('laman').map((c) => [c.ke, c]));
    const page = json<{ shots: { answer: string; issue: string; src: string; width: number; height: number }[] }>('site/data/answer-shots.json').shots;
    expect(page.map((s) => s.answer).sort()).toEqual(['blocked', 'complete', 'review']);
    for (const s of page) {
      const name = s.src.replace('/product/', '');
      const c = byName.get(name);
      expect(c, `${s.src} is not a cut listed under laman in deck/potong.json`).toBeDefined();
      expect([s.width, s.height], s.src).toEqual([c!.w, c!.h]);
      // The work item named under the picture is the one in the capture.
      expect(captured.find((x) => x.file === c!.dari)?.shipment, s.src).toBe(s.issue);
      // PELAN N6: each picture at most 200 KB.
      expect(read(`site/public${s.src}`).length, s.src).toBeLessThanOrEqual(200 * 1024);
    }
    for (const c of byName.values()) {
      expect(shots.has(c.dari), `${c.dari} is not a capture in video/shots.json`).toBe(true);
      const kept = decode(read(`site/public/product/${c.ke}`));
      const fresh = cutOne(c);
      expect([kept.width, kept.height], c.ke).toEqual([c.w, c.h]);
      expect(Buffer.from(kept.data.buffer).equals(Buffer.from(fresh.data.buffer)), `${c.ke} is stale`).toBe(true);
    }
  }, 60_000);

  it('the Devpost image gallery: one real 3:2 cut per caption, in caption order, the first a Blocked shipment (JG5)', () => {
    const captured = json<{ shots: { file: string; decision?: string }[] }>('video/shots.json').shots;
    const list = cuts('galeri');
    const sub = read('docs/SUBMISSION.md').toString('utf8');
    const gallery = sub.slice(sub.indexOf('## Image gallery\n'), sub.indexOf('\n## ', sub.indexOf('## Image gallery\n') + 1));
    const lines = gallery.split('\n').filter((l) => /^\d+\. /.test(l));
    // Every caption names its file, and the files are exactly the listed cuts, in the same order.
    const named = lines.map((l) => l.match(/^\d+\. `docs\/galeri\/([\w-]+\.png)` \S/)?.[1]);
    expect(named).toEqual(list.map((c) => c.ke));
    expect(list.length).toBe(8);
    // Devpost refuses to save the whole form when one caption is longer than 140 characters.
    for (const l of lines) {
      const caption = l.replace(/^\d+\. `[^`]+` /, '').trim();
      expect(caption.length, caption).toBeLessThanOrEqual(140);
    }
    // Image 1 is the consequence a buyer can count: a Blocked shipment.
    expect(captured.find((s) => s.file === list[0]!.dari)?.decision).toBe('blocked');
    for (const c of list) {
      expect(captured.some((s) => s.file === c.dari), `${c.dari} is not a capture in video/shots.json`).toBe(true);
      expect(c.w * 2, `${c.ke} is not 3:2`).toBe(c.h * 3);
      const file = read(`docs/galeri/${c.ke}`);
      // Devpost help (know-your-submission-steps): JPG, PNG or GIF, 5 MB max, 3:2 for best results.
      expect(file.length, c.ke).toBeLessThanOrEqual(5 * 1024 * 1024);
      const kept = decode(file);
      expect([kept.width, kept.height], c.ke).toEqual([c.w, c.h]);
      expect(Buffer.from(kept.data.buffer).equals(Buffer.from(cutOne(c).data.buffer)), `${c.ke} is stale`).toBe(true);
    }
  }, 60_000);

  it('a cut outside the capture is refused instead of padded', () => {
    const png = { width: 4, height: 3, data: new Uint8Array(4 * 3 * 4), depth: 8, channels: 4 };
    expect(() => crop(png, { x: 2, y: 0, w: 3, h: 1 })).toThrow(/outside/);
    expect(crop(png, { x: 1, y: 1, w: 3, h: 2 })).toMatchObject({ width: 3, height: 2 });
  });

  it('the deck says what comes next: at least three steps, each with what it opens', () => {
    const { slaid } = json<{ slaid: { jenis: string; langkah?: { nama: string; buka: string }[] }[] }>('deck/kandungan.json');
    const next = slaid.filter((s) => s.jenis === 'seterusnya');
    expect(next).toHaveLength(1);
    expect(next[0]!.langkah!.length).toBeGreaterThanOrEqual(3);
    for (const step of next[0]!.langkah!) expect(step.nama && step.buka).toBeTruthy();
  });

  it('the deck has exactly one bonus slide and it names the bonus prize chosen in docs/SUBMISSION.md', () => {
    const { slaid } = json<{ slaid: { kriteria?: string; gambar?: string }[] }>('deck/kandungan.json');
    const bonus = slaid.filter((s) => s.kriteria?.startsWith('Bonus: '));
    expect(bonus).toHaveLength(1);
    const prize = /^## Bonus prize\n\n(.+)$/m.exec(read('docs/SUBMISSION.md').toString('utf8'))?.[1]?.trim();
    expect(prize).toBeTruthy();
    expect(bonus[0]!.kriteria).toBe(`Bonus: ${prize}`);
    expect(bonus[0]!.gambar).toBeTruthy();
  });

  it('video/JANA.json passed its own measurement with the owner voice, under the event limit', () => {
    const v = json<{ enjin: string; ukur: { tempoh_video: number; lulus: boolean }; suara: { penjana: string; baris: { id: string }[] } }>('video/JANA.json');
    expect(v.enjin).toBe('pakej-juri');
    expect(v.ukur.lulus).toBe(true);
    expect(v.ukur.tempoh_video).toBeLessThan(300);
    expect(v.suara.penjana).toBe('vp');
    const lines = json<{ baris: { id: string }[] }>('video/skrip.json').baris.map((b) => b.id);
    expect(v.suara.baris.map((b) => b.id)).toEqual(lines);
  });
});
