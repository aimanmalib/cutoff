// «Save plot set» on the Cutoff page (PELAN C7): the plan the page sends — start request, then chunks under the limit.
import { describe, expect, it } from 'vitest';
import { EXAMPLE, EMPTY_META, byteLength, checkText, savePlan, CHUNK_MAX_BYTES } from '../static/page/src/model.js';

const meta = { ...EMPTY_META, supplier: 'Koperasi Contoh', commodity: 'cocoa', country: 'ci', periodStart: '2026-01-01', periodEnd: '2026-06-30' };
const sha = 'c'.repeat(64);

describe('savePlan', () => {
  it('sends set details once and every plot with its findings and screening', () => {
    const checked = checkText(EXAMPLE, meta);
    const first = checked.report.plots[0]!.index;
    const screens = new Map([[first, { result: { status: 'done', forestShare: 0.29 }, imageUrl: 'https://ies-ows.jrc.ec.europa.eu/x' }]]);
    const plan = savePlan(checked, screens, meta, sha);
    if ('error' in plan) throw new Error(plan.error);
    expect(plan.start).toMatchObject({ supplier: 'Koperasi Contoh', commodity: 'cocoa', country: 'CI', periodStart: '2026-01-01', fileSha256: sha, plotCount: checked.report.plots.length });
    const plots = plan.chunks.flat();
    expect(plots.map((p) => p.index)).toEqual(checked.report.plots.map((p) => p.index));
    expect(plots[0]!.screening).toMatchObject({ forestShare: 0.29, imageUrl: 'https://ies-ows.jrc.ec.europa.eu/x' });
    expect(plots[1]!.screening).toBeNull();
    for (const p of plots) for (const f of p.findings) expect(f).not.toHaveProperty('cite');
  });

  it('splits into chunks that each fit the limit', () => {
    const checked = checkText(EXAMPLE, meta);
    const one = byteLength(JSON.stringify(savePlan(checked, new Map(), meta, sha, CHUNK_MAX_BYTES)));
    const limit = Math.ceil(one / 2) + 200;
    const plan = savePlan(checked, new Map(), meta, sha, limit);
    if ('error' in plan) throw new Error(plan.error);
    expect(plan.chunks.length).toBeGreaterThan(1);
    for (const c of plan.chunks) expect(byteLength(JSON.stringify({ setId: '00000000-0000-0000-0000-000000000000', plots: c }))).toBeLessThanOrEqual(limit);
  });

  it('asks for supplier, commodity and country; refuses a plot larger than one chunk', () => {
    const checked = checkText(EXAMPLE, meta);
    expect(savePlan(checked, new Map(), { ...meta, supplier: ' ' }, sha)).toEqual({ error: 'needsMeta' });
    expect(savePlan(checked, new Map(), meta, sha, 300)).toEqual({ error: 'tooLarge' });
  });
});
