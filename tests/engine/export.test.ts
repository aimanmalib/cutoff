// PELAN C8: the export's own output goes back through the engine — G1 (format), G2 (range), G3 (decimals) and G8 (one
// country per file) pass on every file it writes. Fixtures are frozen synthetic plots; rules come from config/rules.json.
import { describe, expect, it } from 'vitest';
import rules from '../../config/rules.json' with { type: 'json' };
import { defaultEngine } from '../../engine/bundled.js';
import { buildExport, coordinateText, exportRules, type ExportPlot, type ExportSet, type Finding, type Position } from '../../engine/index.js';

const R = exportRules(rules);
const f = (check: Finding['check'], outcome: Finding['outcome'], reason = 'x'): Finding => ({ check, outcome, reason, params: {} });
const square = (lon: number, lat: number, d = 0.003): Position[] => [
  [lon, lat],
  [lon + d, lat],
  [lon + d, lat + d],
  [lon, lat + d],
  [lon, lat],
];
const sets: ExportSet[] = [
  { id: 'sGH', supplier: 'Sample Co-op A', commodity: 'cocoa', country: 'gh', findings: [] },
  { id: 'sCI', supplier: 'Sample Co-op B', commodity: 'cocoa', country: 'CI', findings: [] },
  { id: 'sMIX', supplier: 'Sample Co-op C', commodity: 'cocoa', country: 'GH', findings: [f('G8', 'blocked', 'mixedCountries')] },
];
const poly = (id: string, setId: string, index: number, lon: number, lat: number, findings: Finding[] = []): ExportPlot => ({
  id, setId, index, label: `Plot ${id}`, kind: 'polygon', points: [], polygons: [[square(lon, lat)]], areaHa: 11, findings,
});
const plots: ExportPlot[] = [
  poly('g2', 'sGH', 1, -1.5, 6.6),
  poly('g1', 'sGH', 0, -1.6, 6.7),
  { id: 'g3', setId: 'sGH', index: 2, label: 'Plot g3', kind: 'point', points: [[-1.55, 6.65]], polygons: [], areaHa: 2.5, findings: [] },
  { id: 'g4', setId: 'sGH', index: 3, label: 'Plot g4', kind: 'point', points: [[-1.45, 6.75]], polygons: [], areaHa: 4, findings: [f('G6', 'note', 'assumedArea')] },
  poly('g5', 'sGH', 4, -1.4, 6.8, [f('G4', 'blocked', 'selfCrossing')]),
  poly('c1', 'sCI', 0, -5.3, 6.8),
  { id: 'c2', setId: 'sCI', index: 1, label: 'Plot c2', kind: 'other', points: [], polygons: [], areaHa: null, findings: [] },
  poly('m1', 'sMIX', 0, -1.3, 6.9),
];
const out = buildExport('CUT-12', sets, plots, R);

describe('buildExport', () => {
  it('writes one file per country of production, named from config', () => {
    expect(out.files.map((x) => x.country)).toEqual(['CI', 'GH']);
    expect(out.files.map((x) => x.name)).toEqual(['CUT-12-CI-plots.geojson', 'CUT-12-GH-plots.geojson']);
    expect(out.files.map((x) => x.plots)).toEqual([1, 4]);
  });

  it('keeps file order within a set and writes the Information System properties', () => {
    const gh = JSON.parse(out.files[1]!.text);
    expect(gh.type).toBe('FeatureCollection');
    expect(gh.features.map((x: { properties: Record<string, unknown> }) => x.properties.ProductionPlace)).toEqual(['Plot g1', 'Plot g2', 'Plot g3', 'Plot g4']);
    expect(gh.features[0].properties).toEqual({ ProducerName: 'Sample Co-op A', ProducerCountry: 'GH', ProductionPlace: 'Plot g1' });
    expect(gh.features[2].properties.Area).toBe(2.5);
    expect(gh.features[3].properties).not.toHaveProperty('Area');
    expect(gh.features[2].geometry.type).toBe('Point');
  });

  it('leaves out blocked plots, blocked files and plots without geometry, and names each', () => {
    expect(out.omitted.map((o) => [o.why, o.plotId ?? o.setId])).toEqual([
      ['fileBlocked', 'sMIX'],
      ['plotBlocked', 'g5'],
      ['noGeometry', 'c2'],
    ]);
    expect(out.omitted[1]!.finding?.check).toBe('G4');
  });

  it('passes G1, G2, G3 and G8 on its own output', () => {
    const engine = defaultEngine();
    for (const file of out.files) {
      const report = engine.check(file.text, { commodity: 'cocoa', country: file.country });
      const fileCheck = (id: string) => report.file.filter((r) => r.check === id).map((r) => r.outcome);
      expect(fileCheck('G1')).toEqual(['pass']);
      expect(fileCheck('G8')).toEqual(['pass']);
      expect(report.plots).toHaveLength(file.plots);
      for (const p of report.plots) {
        for (const id of ['G2', 'G3']) expect(p.results.filter((r) => r.check === id).map((r) => r.outcome), `${file.name} ${p.label} ${id}`).toEqual(['pass']);
      }
    }
  });

  it('does not pad a plot whose file had too few decimals (G3 stays visible)', () => {
    const short = buildExport('K', [sets[0]!], [poly('s', 'sGH', 0, -1.6, 6.7, [f('G3', 'warn', 'fewDecimals')])], R);
    expect(short.files[0]!.text).toContain('[-1.6,6.7]');
    const report = defaultEngine().check(short.files[0]!.text, { country: 'GH' });
    expect(report.plots[0]!.results.find((r) => r.check === 'G3')?.outcome).not.toBe('pass');
  });

  it('writes nothing when nothing is exportable', () => {
    expect(buildExport('K', [sets[2]!], [plots[7]!], R).files).toEqual([]);
  });
});

describe('coordinateText', () => {
  it('pads to the configured digits only when asked', () => {
    expect(coordinateText(101.5, 6, true)).toBe('101.500000');
    expect(coordinateText(-1.6123456789, 6, true)).toBe('-1.6123456789');
    expect(coordinateText(3, 6, true)).toBe('3.000000');
    expect(coordinateText(1e-7, 6, true)).toBe('0.0000001');
    expect(coordinateText(101.5, 6, false)).toBe('101.5');
  });
});

describe('exportRules', () => {
  it('rejects a config without a file name', () => {
    expect(() => exportRules({ ...rules, export: {} })).toThrow(/export.fileName/);
  });
});
