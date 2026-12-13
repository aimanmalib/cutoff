// In-memory ShipmentStore with the same behaviour as the SQL one: unit tests and the preview server (npm run pratonton).
import type { Finding } from '../../engine/index.js';
import type { AuditRow, EvidenceRow, LinkRow, NewPlot, NewSet, PlotGeometry, PlotRow, SetSummary, ShipmentStore } from './shipment-store.js';

export function memoryShipmentStore(newId: () => string = counter(), now: () => Date = () => new Date()): ShipmentStore & { dump(): unknown } {
  const sets = new Map<string, SetSummary & { findings: Finding[]; isSample?: boolean }>();
  const plots = new Map<string, PlotRow & { geometry: NewPlot }>();
  const links = new Map<string, LinkRow[]>();
  const evidence: EvidenceRow[] = [];
  const audit: AuditRow[] = [];
  const settings = new Map<string, string>();
  const plain = ({ findings: _f, isSample: _s, ...s }: SetSummary & { findings: Finding[]; isSample?: boolean }): SetSummary => s;

  return {
    async createSet(set: NewSet) {
      const id = newId();
      sets.set(id, {
        id,
        supplier: set.supplier,
        commodity: set.commodity,
        country: set.country,
        periodStart: set.periodStart,
        periodEnd: set.periodEnd,
        plotCount: set.plotCount,
        status: 'saving',
        createdAt: now().toISOString(),
        findings: set.findings,
        isSample: set.isSample,
      });
      return id;
    },
    async addPlots(setId, list) {
      for (const p of list) {
        const id = newId();
        plots.set(id, { id, setId, index: p.index, label: p.label.slice(0, 100), kind: p.kind, areaHa: p.areaHa, findings: p.findings, screening: p.screening, geometry: p });
      }
      return list.length;
    },
    async finishSet(setId) {
      const s = sets.get(setId);
      const saved = [...plots.values()].filter((p) => p.setId === setId).length;
      const expected = s?.plotCount ?? -1;
      const ready = saved === expected;
      if (s && ready) s.status = 'ready';
      return { saved, expected, ready };
    },
    async listSets(limit) {
      return [...sets.values()]
        .filter((s) => s.status === 'ready')
        .reverse()
        .slice(0, limit)
        .map(plain);
    },
    async getSets(ids) {
      return ids.flatMap((id) => (sets.has(id) ? [plain(sets.get(id)!)] : []));
    },
    async setFindings(ids) {
      return new Map(ids.flatMap((id) => (sets.has(id) ? [[id, sets.get(id)!.findings] as const] : [])));
    },
    async getPlots(setIds) {
      return [...plots.values()]
        .filter((p) => setIds.includes(p.setId))
        .map(({ geometry: _g, ...p }) => p)
        .sort((a, b) => (a.setId === b.setId ? a.index - b.index : a.setId < b.setId ? -1 : 1));
    },
    async getGeometry(plotId) {
      const p = plots.get(plotId);
      return p ? { kind: p.geometry.kind, points: p.geometry.points, polygons: p.geometry.polygons, areaHa: p.areaHa } : null;
    },
    async getGeometries(plotIds) {
      const out = new Map<string, PlotGeometry>();
      for (const id of plotIds) {
        const p = plots.get(id);
        if (p) out.set(id, { kind: p.geometry.kind, points: p.geometry.points, polygons: p.geometry.polygons, areaHa: p.areaHa });
      }
      return out;
    },
    async links(issueId) {
      return [...(links.get(issueId) ?? [])];
    },
    async allLinks(limit) {
      const all = [...links].flatMap(([issueId, list]) => list.map((l) => ({ issueId, setId: l.setId })));
      return all.reverse().slice(0, Math.max(1, Math.floor(limit)));
    },
    async link(issueId, setId, commodity, quantityKg) {
      const list = links.get(issueId) ?? [];
      const at = list.findIndex((l) => l.setId === setId);
      if (at >= 0) list[at] = { ...list[at]!, quantityKg };
      else list.push({ setId, commodity, quantityKg });
      links.set(issueId, list);
    },
    async unlink(issueId, setId) {
      links.set(
        issueId,
        (links.get(issueId) ?? []).filter((l) => l.setId !== setId),
      );
    },
    async addEvidence(plotId, note, reviewer) {
      const row = { id: newId(), plotId, note, reviewer, at: now().toISOString() };
      evidence.push(row);
      return row;
    },
    async evidence(plotIds) {
      return evidence.filter((e) => plotIds.includes(e.plotId));
    },
    async audit(account, action, subject, detail) {
      audit.push({ account, action, subject, detail: JSON.stringify(detail ?? null), at: now().toISOString() });
    },
    async auditFor(subject, limit) {
      return audit
        .filter((a) => subject === null || a.subject === subject)
        .reverse()
        .slice(0, limit);
    },
    async getSettings() {
      return Object.fromEntries(settings);
    },
    async putSetting(name, value) {
      settings.set(name, value);
    },
    async setScreening(plotId, screening) {
      const p = plots.get(plotId);
      if (p) p.screening = screening;
    },
    async removeSample() {
      const ids = new Set([...sets.values()].filter((s) => s.isSample).map((s) => s.id));
      const gone = [...plots.values()].filter((p) => ids.has(p.setId)).map((p) => p.id);
      const out = { suppliers: new Set([...sets.values()].filter((s) => ids.has(s.id)).map((s) => `${s.supplier}|${s.country}`)).size, sets: ids.size, plots: gone.length, links: 0, evidence: 0 };
      for (const [issue, list] of links) {
        const kept = list.filter((l) => !ids.has(l.setId));
        out.links += list.length - kept.length;
        links.set(issue, kept);
      }
      for (let i = evidence.length - 1; i >= 0; i--) if (gone.includes(evidence[i]!.plotId)) (evidence.splice(i, 1), out.evidence++);
      for (const id of gone) plots.delete(id);
      for (const id of ids) sets.delete(id);
      return out;
    },
    dump: () => ({ sets: sets.size, plots: plots.size, links: Object.fromEntries(links), evidence: evidence.length, audit: audit.length }),
  };
}

function counter(): () => string {
  let n = 0;
  return () => `id-${++n}`;
}
