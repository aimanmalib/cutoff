// The judge deck and video records stay in step with what was generated (PELAN J1): a deck PDF edited or regenerated
// without its record, or a video record that never passed its own measurement, fails here instead of at submission.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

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
