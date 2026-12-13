// Evidence summary page (PELAN C8): escapes every value, names each file, plot, left-out plot and source, in the caller's
// language. Fixtures are frozen synthetic data.
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import { buildExport, exportRules, type DecisionReason } from '../../engine/index.js';
import type { PanelState } from '../../src/shipment-api.js';
import { esc, evidenceSummary } from '../../static/panel/src/summary.js';

const ring = [[-5.3, 6.8], [-5.297, 6.8], [-5.297, 6.803], [-5.3, 6.8]] as const;
const blocked = { check: 'G4' as const, outcome: 'blocked' as const, reason: 'selfCrossing', params: {} };
const reason: DecisionReason = { code: 'check', outcome: 'blocked', actor: 'supplier', plotId: 'p2', plotLabel: 'P<2>', check: 'G4', reason: 'selfCrossing', params: {} };
const state = {
  issueKey: 'CUT-7',
  linked: [{ id: 's1', supplier: 'Co-op <b>A</b>', commodity: 'cocoa', country: 'CI', periodStart: null, periodEnd: null, plotCount: 2, status: 'ready', createdAt: '2026-12-13T08:00:00.000Z', quantityKg: null }],
  available: [],
  decision: { outcome: 'blocked', reasons: [reason], plots: 2, evidenced: 0 },
  plots: [
    { id: 'p1', setId: 's1', index: 0, label: 'P1', kind: 'polygon', areaHa: 9.9, findings: [], screening: { status: 'done', forestShare: 0.29, layer: 'gfc2020_v4', at: '2026-12-13T08:00:00.000Z' }, evidence: [{ note: 'Field visit', reviewer: 'acc-1', at: '2026-12-13T09:00:00.000Z' }] },
    { id: 'p2', setId: 's1', index: 1, label: 'P<2>', kind: 'polygon', areaHa: 9.9, findings: [blocked], screening: null, evidence: [] },
  ],
  tasks: [],
  settings: { layer: 'gfc2020_v4', evidenceSharePct: 5 },
  audit: [],
  names: { 'acc-1': 'Rina Contoh' },
} as unknown as PanelState;
const result = buildExport(
  'CUT-7',
  [{ id: 's1', supplier: 'Co-op <b>A</b>', commodity: 'cocoa', country: 'CI', findings: [] }],
  [
    { id: 'p1', setId: 's1', index: 0, label: 'P1', kind: 'polygon', points: [], polygons: [[[...ring]]], areaHa: 9.9, findings: [] },
    { id: 'p2', setId: 's1', index: 1, label: 'P<2>', kind: 'polygon', points: [], polygons: [[[...ring]]], areaHa: 9.9, findings: [blocked] },
  ],
  exportRules(rules),
);
const make = (s: typeof en, lang: string) =>
  evidenceSummary({
    s, lang, key: 'CUT-7', at: new Date('2026-12-13T10:00:00Z'), state, result,
    reasonText: (r) => `${r.plotLabel}: ${r.reason}`,
    findingText: (f) => `${f.check} text`,
    who: (id) => state.names[id] ?? id,
  });

describe('evidenceSummary', () => {
  it('escapes values and names file, plots, decision, left-out plot and sources', () => {
    const html = make(en, 'en');
    expect(html).not.toContain('<b>A</b>');
    expect(html).toContain(esc('Co-op <b>A</b>'));
    expect(html).toContain('P&lt;2&gt;: selfCrossing');
    expect(html).toContain('<code>CUT-7-CI-plots.geojson</code>');
    expect(html).toContain(en.panel.outcome.blocked);
    expect(html).toContain('29 % (gfc2020_v4');
    expect(html).toContain('Field visit (Rina Contoh');
    expect(html).toContain('<strong>P&lt;2&gt;</strong>: G4 text');
    expect(html).toContain('Section 3.1.6');
    expect(html).toContain('Joint Research Centre');
    expect(html).not.toMatch(/submit(?! anything)/i);
  });

  it('follows the caller language', () => {
    const html = make(ms as unknown as typeof en, 'ms');
    expect(html).toContain('<html lang="ms">');
    expect(html).toContain('Ringkasan bukti bagi CUT-7');
    expect(html).toContain(ms.panel.export.doc.notice);
  });
});
