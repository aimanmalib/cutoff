// SQL ShipmentStore against a recording fake: one statement per query, parameters bound (never inlined), chunk insert
// as one multi-row statement, JSON columns read back.
import { describe, expect, it } from 'vitest';
import { sqlShipmentStore } from '../../src/storage/shipment-store.js';
import type { SqlLike } from '../../src/storage/probe.js';

function fake(answers: Record<string, unknown[]> = {}) {
  const calls: { q: string; args: unknown[] }[] = [];
  const sql: SqlLike = {
    prepare<T>(q: string) {
      return {
        bindParams: (...args: unknown[]) => ({
          execute: async () => {
            calls.push({ q, args });
            const key = Object.keys(answers).find((k) => q.startsWith(k));
            return { rows: (key ? answers[key] : []) as T[] };
          },
        }),
      };
    },
  };
  let n = 0;
  return { calls, store: sqlShipmentStore(sql, () => `u${++n}`) };
}

describe('sqlShipmentStore', () => {
  it('creates the supplier once, the set as saving, and keeps file findings', async () => {
    const { calls, store } = fake();
    const id = await store.createSet({ supplier: "O'Brien; DROP", commodity: 'cocoa', country: 'CI', periodStart: null, periodEnd: null, fileSha256: 'a'.repeat(64), plotCount: 2, findings: [], isSample: false });
    expect(id).toBe('u2');
    expect(calls.map((c) => c.q.split(' ').slice(0, 3).join(' '))).toEqual(['SELECT id FROM', 'INSERT INTO supplier', 'INSERT INTO plot_set', 'INSERT INTO plot_set_file']);
    expect(calls[1]!.args).toContain("O'Brien; DROP");
    for (const c of calls) expect(c.q).not.toContain("O'Brien");
  });

  it('inserts a chunk as one statement with eight parameters per plot', async () => {
    const { calls, store } = fake();
    const plot = { index: 0, label: 'P', kind: 'point' as const, points: [[1, 2] as const], polygons: [], areaHa: 4, findings: [], screening: null };
    await store.addPlots('s1', [plot, { ...plot, index: 1 }, { ...plot, index: 2 }]);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.args).toHaveLength(24);
    expect(calls[0]!.q.match(/\(\?, \?, \?, \?, \?, \?, \?, \?\)/g)).toHaveLength(3);
  });

  it('reads plots back sorted by file position with findings and screening parsed', async () => {
    const { store } = fake({
      'SELECT id, plot_set_id': [
        { id: 'b', plot_set_id: 's1', ref: 'P2', kind: 'polygon', area_ha: '1.5', checks: '{"index":1,"findings":[{"check":"G3","outcome":"warn","reason":"fewDecimals","params":{}}]}', screening: null },
        { id: 'a', plot_set_id: 's1', ref: 'P1', kind: 'polygon', area_ha: null, checks: '{"index":0,"findings":[]}', screening: '{"status":"done","forestShare":0.2}' },
      ],
    });
    const rows = await store.getPlots(['s1']);
    expect(rows.map((r) => r.label)).toEqual(['P1', 'P2']);
    expect(rows[1]).toMatchObject({ areaHa: 1.5, findings: [{ check: 'G3' }] });
    expect(rows[0]!.screening).toMatchObject({ forestShare: 0.2 });
  });

  it('reads geometry of many plots in one bound statement (export pages)', async () => {
    const { calls, store } = fake({
      'SELECT id, kind, geometry': [
        { id: 'p1', kind: 'point', geometry: '{"points":[[-5.5,6.5]],"polygons":[]}', area_ha: '2.5' },
        { id: 'p2', kind: 'odd', geometry: 'not json', area_ha: null },
      ],
    });
    const got = await store.getGeometries(['p1', 'p2']);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.q).toContain('WHERE id IN (?, ?)');
    expect(calls[0]!.args).toEqual(['p1', 'p2']);
    expect(got.get('p1')).toEqual({ kind: 'point', points: [[-5.5, 6.5]], polygons: [], areaHa: 2.5 });
    expect(got.get('p2')).toEqual({ kind: 'other', points: [], polygons: [], areaHa: null });
    expect((await store.getGeometries([])).size).toBe(0);
    expect(calls).toHaveLength(1);
  });

  it('lists every shipment link newest first, bounded, issue ids as strings (Rovo actions)', async () => {
    const { calls, store } = fake({ 'SELECT issue_id, plot_set_id': [{ issue_id: 10101, plot_set_id: 's1' }] });
    expect(await store.allLinks(7.9)).toEqual([{ issueId: '10101', setId: 's1' }]);
    expect(calls[0]!.q).toBe('SELECT issue_id, plot_set_id FROM shipment_link ORDER BY created_at DESC LIMIT 7');
  });

  it('marks a set ready only when every plot arrived', async () => {
    const { calls, store } = fake({ 'SELECT COUNT(*)': [{ n: 2 }], 'SELECT plot_count': [{ plot_count: 2 }] });
    expect(await store.finishSet('s1')).toEqual({ saved: 2, expected: 2, ready: true });
    expect(calls.at(-1)!.q).toMatch(/^UPDATE plot_set SET status/);
  });

  it('removes the sample children first (no cascades in Forge SQL), counting each, and only orphaned sample suppliers', async () => {
    const { calls, store } = fake({ 'SELECT id FROM plot_set WHERE is_sample': [{ id: 's1' }, { id: 's2' }], 'SELECT COUNT(*)': [{ n: 3 }] });
    expect(await store.removeSample()).toEqual({ suppliers: 3, sets: 2, plots: 3, links: 3, evidence: 3 });
    const deletes = calls.filter((c) => c.q.startsWith('DELETE')).map((c) => c.q.split(' ')[2]);
    expect(deletes).toEqual(['evidence', 'shipment_link', 'plot', 'plot_set_file', 'plot_set', 'supplier']);
    for (const c of calls.filter((x) => x.q.includes('IN (?, ?)'))) expect(c.args).toEqual(['s1', 's2']);
    expect(calls.at(-1)!.q).toMatch(/is_sample = 1 AND id NOT IN \(SELECT supplier_id FROM plot_set\)/);
  });

  it('with no sample sets only clears orphaned sample suppliers', async () => {
    const { calls, store } = fake();
    expect(await store.removeSample()).toEqual({ suppliers: 0, sets: 0, plots: 0, links: 0, evidence: 0 });
    expect(calls.filter((c) => c.q.startsWith('DELETE')).map((c) => c.q.split(' ')[2])).toEqual(['supplier']);
  });

  it('stores a live screening as JSON on one plot', async () => {
    const { calls, store } = fake();
    await store.setScreening('p1', { status: 'done', forestShare: 0 } as never);
    expect(calls[0]).toEqual({ q: 'UPDATE plot SET screening = ? WHERE id = ?', args: ['{"status":"done","forestShare":0}', 'p1'] });
  });
});
