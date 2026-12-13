// Plot sets, shipment links, evidence, audit and admin settings (PRD §5.2) in Forge SQL. The resolver functions in
// src/shipment-api.ts only see the ShipmentStore interface: the SQL version runs in Forge, the memory version in tests and
// in the preview server. Forge SQL rules (docs/P0.md §4): one statement per query, no foreign keys.
import type { Finding, PolygonRings, Position } from '../../engine/index.js';
import type { SqlLike } from './probe.js';

export interface StoredScreening {
  status: 'done' | 'unavailable';
  signal: 'forest' | 'edge' | 'none' | 'unavailable';
  forestShare: number | null;
  layer: string;
  at: string;
  bbox: { minLat: number; minLon: number; maxLat: number; maxLon: number };
  width: number;
  height: number;
  metresPerPixel: number;
  assumedHa: number | null;
  centrePixel: boolean;
  notice: string;
  imageUrl: string | null;
}

export interface NewSet {
  supplier: string;
  commodity: string;
  country: string;
  periodStart: string | null;
  periodEnd: string | null;
  fileSha256: string;
  plotCount: number;
  findings: Finding[];
  isSample: boolean;
}

export interface NewPlot {
  index: number;
  label: string;
  kind: 'point' | 'polygon' | 'other';
  points: Position[];
  polygons: PolygonRings[];
  areaHa: number | null;
  findings: Finding[];
  screening: StoredScreening | null;
}

export interface SetSummary {
  id: string;
  supplier: string;
  commodity: string;
  country: string;
  periodStart: string | null;
  periodEnd: string | null;
  plotCount: number;
  status: 'saving' | 'ready';
  createdAt: string;
}

/** A stored plot without its geometry (the panel loads geometry for one plot at a time). */
export interface PlotRow {
  id: string;
  setId: string;
  index: number;
  label: string;
  kind: string;
  areaHa: number | null;
  findings: Finding[];
  screening: StoredScreening | null;
}

export interface PlotGeometry {
  kind: 'point' | 'polygon' | 'other';
  points: Position[];
  polygons: PolygonRings[];
  areaHa: number | null;
}

export interface LinkRow {
  setId: string;
  commodity: string;
  quantityKg: number | null;
}

export interface EvidenceRow {
  id: string;
  plotId: string;
  note: string;
  reviewer: string;
  at: string;
}

export interface AuditRow {
  account: string | null;
  action: string;
  subject: string;
  detail: string;
  at: string;
}

export interface ShipmentStore {
  createSet(set: NewSet): Promise<string>;
  addPlots(setId: string, plots: NewPlot[]): Promise<number>;
  /** Marks the set ready when every plot arrived; returns the stored count. */
  finishSet(setId: string): Promise<{ saved: number; expected: number; ready: boolean }>;
  listSets(limit: number): Promise<SetSummary[]>;
  getSets(ids: readonly string[]): Promise<SetSummary[]>;
  setFindings(ids: readonly string[]): Promise<Map<string, Finding[]>>;
  getPlots(setIds: readonly string[]): Promise<PlotRow[]>;
  getGeometry(plotId: string): Promise<PlotGeometry | null>;
  /** Geometry of several plots at once (the export pages through the linked plots). */
  getGeometries(plotIds: readonly string[]): Promise<Map<string, PlotGeometry>>;
  links(issueId: string): Promise<LinkRow[]>;
  /** Every work item ↔ set link, newest first, at most `limit` rows (Rovo actions list shipments across the site). */
  allLinks(limit: number): Promise<{ issueId: string; setId: string }[]>;
  link(issueId: string, setId: string, commodity: string, quantityKg: number | null): Promise<void>;
  unlink(issueId: string, setId: string): Promise<void>;
  addEvidence(plotId: string, note: string, reviewer: string): Promise<EvidenceRow>;
  evidence(plotIds: readonly string[]): Promise<EvidenceRow[]>;
  audit(account: string | null, action: string, subject: string, detail: unknown): Promise<void>;
  auditFor(subject: string | null, limit: number): Promise<AuditRow[]>;
  getSettings(): Promise<Record<string, string>>;
  putSetting(name: string, value: string): Promise<void>;
  /** Replaces one plot's stored 2020 screening («Re-run live» on the sample). */
  setScreening(plotId: string, screening: StoredScreening): Promise<void>;
  /** Deletes every row «Load sample» stored (is_sample = 1) and what hangs off it; returns how many of each. */
  removeSample(): Promise<SampleRemoved>;
}

export interface SampleRemoved {
  suppliers: number;
  sets: number;
  plots: number;
  links: number;
  evidence: number;
}

const iso = (v: unknown): string => (v instanceof Date ? v.toISOString() : typeof v === 'string' ? new Date(v.replace(' ', 'T') + (/[zZ+]/.test(v) ? '' : 'Z')).toISOString() : '');
const day = (v: unknown): string | null => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'string' && v ? v.slice(0, 10) : null);
const parse = <T>(text: unknown, fallback: T): T => {
  if (typeof text !== 'string' || !text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
};
function geometryOf(r: { kind: string; geometry: string; area_ha: number | null }): PlotGeometry {
  const g = parse<{ points: Position[]; polygons: PolygonRings[] }>(r.geometry, { points: [], polygons: [] });
  return { kind: r.kind === 'point' || r.kind === 'polygon' ? r.kind : 'other', points: g.points, polygons: g.polygons, areaHa: r.area_ha === null ? null : Number(r.area_ha) };
}
const marks = (n: number) => Array.from({ length: n }, () => '?').join(', ');

interface SetRowSql {
  id: string;
  supplier: string;
  commodity: string;
  country: string;
  period_from: unknown;
  period_to: unknown;
  plot_count: number;
  status: string;
  created_at: unknown;
}
const SET_SELECT =
  'SELECT s.id, p.name AS supplier, s.commodity, s.country, s.period_from, s.period_to, s.plot_count, s.status, s.created_at FROM plot_set s JOIN supplier p ON p.id = s.supplier_id';
const toSummary = (r: SetRowSql): SetSummary => ({
  id: r.id,
  supplier: r.supplier,
  commodity: r.commodity,
  country: r.country,
  periodStart: day(r.period_from),
  periodEnd: day(r.period_to),
  plotCount: Number(r.plot_count),
  status: r.status === 'ready' ? 'ready' : 'saving',
  createdAt: iso(r.created_at),
});

export function sqlShipmentStore(sql: SqlLike, newId: () => string = () => crypto.randomUUID()): ShipmentStore {
  const run = <T = unknown>(q: string, ...args: unknown[]) => sql.prepare<T>(q).bindParams(...args).execute();
  return {
    async createSet(set) {
      const found = await run<{ id: string }>('SELECT id FROM supplier WHERE name = ? AND country = ? LIMIT 1', set.supplier, set.country);
      let supplierId = found.rows[0]?.id;
      if (!supplierId) {
        supplierId = newId();
        await run('INSERT INTO supplier (id, name, country, is_sample) VALUES (?, ?, ?, ?)', supplierId, set.supplier, set.country, set.isSample ? 1 : 0);
      }
      const id = newId();
      await run(
        'INSERT INTO plot_set (id, supplier_id, commodity, country, period_from, period_to, file_sha256, plot_count, status, is_sample) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id,
        supplierId,
        set.commodity,
        set.country,
        set.periodStart,
        set.periodEnd,
        set.fileSha256,
        set.plotCount,
        'saving',
        set.isSample ? 1 : 0,
      );
      await run('INSERT INTO plot_set_file (plot_set_id, findings) VALUES (?, ?)', id, JSON.stringify(set.findings));
      return id;
    },
    async addPlots(setId, plots) {
      if (plots.length === 0) return 0;
      const args: unknown[] = [];
      for (const p of plots) {
        args.push(
          newId(),
          setId,
          p.label.slice(0, 100),
          p.kind,
          JSON.stringify({ points: p.points, polygons: p.polygons }),
          p.areaHa,
          JSON.stringify({ index: p.index, findings: p.findings }),
          p.screening ? JSON.stringify(p.screening) : null,
        );
      }
      await run(`INSERT INTO plot (id, plot_set_id, ref, kind, geometry, area_ha, checks, screening) VALUES ${plots.map(() => `(${marks(8)})`).join(', ')}`, ...args);
      return plots.length;
    },
    async finishSet(setId) {
      const n = await run<{ n: number }>('SELECT COUNT(*) AS n FROM plot WHERE plot_set_id = ?', setId);
      const s = await run<{ plot_count: number }>('SELECT plot_count FROM plot_set WHERE id = ?', setId);
      const saved = Number(n.rows[0]?.n ?? 0);
      const expected = Number(s.rows[0]?.plot_count ?? -1);
      const ready = saved === expected;
      if (ready) await run('UPDATE plot_set SET status = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', 'ready', setId);
      return { saved, expected, ready };
    },
    async listSets(limit) {
      const { rows } = await run<SetRowSql>(`${SET_SELECT} WHERE s.status = ? ORDER BY s.created_at DESC LIMIT ${Math.max(1, Math.floor(limit))}`, 'ready');
      return rows.map(toSummary);
    },
    async getSets(ids) {
      if (ids.length === 0) return [];
      const { rows } = await run<SetRowSql>(`${SET_SELECT} WHERE s.id IN (${marks(ids.length)})`, ...ids);
      return rows.map(toSummary);
    },
    async setFindings(ids) {
      const out = new Map<string, Finding[]>();
      if (ids.length === 0) return out;
      const { rows } = await run<{ plot_set_id: string; findings: string }>(`SELECT plot_set_id, findings FROM plot_set_file WHERE plot_set_id IN (${marks(ids.length)})`, ...ids);
      for (const r of rows) out.set(r.plot_set_id, parse<Finding[]>(r.findings, []));
      return out;
    },
    async getPlots(setIds) {
      if (setIds.length === 0) return [];
      const { rows } = await run<{ id: string; plot_set_id: string; ref: string; kind: string; area_ha: number | null; checks: string; screening: string | null }>(
        `SELECT id, plot_set_id, ref, kind, area_ha, checks, screening FROM plot WHERE plot_set_id IN (${marks(setIds.length)})`,
        ...setIds,
      );
      return rows
        .map((r) => {
          const c = parse<{ index: number; findings: Finding[] }>(r.checks, { index: 0, findings: [] });
          return {
            id: r.id,
            setId: r.plot_set_id,
            index: c.index,
            label: r.ref,
            kind: r.kind,
            areaHa: r.area_ha === null ? null : Number(r.area_ha),
            findings: c.findings,
            screening: parse<StoredScreening | null>(r.screening, null),
          };
        })
        .sort((a, b) => (a.setId === b.setId ? a.index - b.index : a.setId < b.setId ? -1 : 1));
    },
    async getGeometry(plotId) {
      const { rows } = await run<{ kind: string; geometry: string; area_ha: number | null }>('SELECT kind, geometry, area_ha FROM plot WHERE id = ?', plotId);
      return rows[0] ? geometryOf(rows[0]) : null;
    },
    async getGeometries(plotIds) {
      if (plotIds.length === 0) return new Map();
      const { rows } = await run<{ id: string; kind: string; geometry: string; area_ha: number | null }>(
        `SELECT id, kind, geometry, area_ha FROM plot WHERE id IN (${marks(plotIds.length)})`,
        ...plotIds,
      );
      return new Map(rows.map((r) => [r.id, geometryOf(r)]));
    },
    async links(issueId) {
      const { rows } = await run<{ plot_set_id: string; commodity: string; quantity_kg: unknown }>(
        'SELECT plot_set_id, commodity, quantity_kg FROM shipment_link WHERE issue_id = ? ORDER BY created_at',
        issueId,
      );
      return rows.map((r) => ({ setId: r.plot_set_id, commodity: r.commodity, quantityKg: r.quantity_kg === null ? null : Number(r.quantity_kg) }));
    },
    async allLinks(limit) {
      const { rows } = await run<{ issue_id: string; plot_set_id: string }>(
        `SELECT issue_id, plot_set_id FROM shipment_link ORDER BY created_at DESC LIMIT ${Math.max(1, Math.floor(limit))}`,
      );
      return rows.map((r) => ({ issueId: String(r.issue_id), setId: r.plot_set_id }));
    },
    async link(issueId, setId, commodity, quantityKg) {
      await run(
        'INSERT INTO shipment_link (id, issue_id, plot_set_id, commodity, quantity_kg) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE quantity_kg = ?',
        newId(),
        issueId,
        setId,
        commodity,
        quantityKg,
        quantityKg,
      );
    },
    async unlink(issueId, setId) {
      await run('DELETE FROM shipment_link WHERE issue_id = ? AND plot_set_id = ?', issueId, setId);
    },
    async addEvidence(plotId, note, reviewer) {
      const id = newId();
      const at = new Date().toISOString();
      await run('INSERT INTO evidence (id, plot_id, note, reviewer_account_id, reviewed_at) VALUES (?, ?, ?, ?, ?)', id, plotId, note, reviewer, at.slice(0, 23).replace('T', ' '));
      return { id, plotId, note, reviewer, at };
    },
    async evidence(plotIds) {
      if (plotIds.length === 0) return [];
      const { rows } = await run<{ id: string; plot_id: string; note: string | null; reviewer_account_id: string; reviewed_at: unknown }>(
        `SELECT id, plot_id, note, reviewer_account_id, reviewed_at FROM evidence WHERE plot_id IN (${marks(plotIds.length)}) ORDER BY reviewed_at`,
        ...plotIds,
      );
      return rows.map((r) => ({ id: r.id, plotId: r.plot_id, note: r.note ?? '', reviewer: r.reviewer_account_id, at: iso(r.reviewed_at) }));
    },
    async audit(account, action, subject, detail) {
      await run('INSERT INTO audit_log (account_id, action, subject, detail) VALUES (?, ?, ?, ?)', account, action, subject, JSON.stringify(detail ?? null));
    },
    async auditFor(subject, limit) {
      const lim = Math.max(1, Math.floor(limit));
      const { rows } = subject
        ? await run<{ account_id: string | null; action: string; subject: string; detail: string; at: unknown }>(
            `SELECT account_id, action, subject, detail, at FROM audit_log WHERE subject = ? ORDER BY id DESC LIMIT ${lim}`,
            subject,
          )
        : await run<{ account_id: string | null; action: string; subject: string; detail: string; at: unknown }>(
            `SELECT account_id, action, subject, detail, at FROM audit_log ORDER BY id DESC LIMIT ${lim}`,
          );
      return rows.map((r) => ({ account: r.account_id, action: r.action, subject: r.subject ?? '', detail: r.detail ?? '', at: iso(r.at) }));
    },
    async getSettings() {
      const { rows } = await run<{ name: string; value: string }>('SELECT name, value FROM setting');
      return Object.fromEntries(rows.map((r) => [r.name, r.value]));
    },
    async setScreening(plotId, screening) {
      await run('UPDATE plot SET screening = ? WHERE id = ?', JSON.stringify(screening), plotId);
    },
    async removeSample() {
      // No foreign keys in Forge SQL (deletes do not cascade): children first, each counted before it goes.
      const ids = (await run<{ id: string }>('SELECT id FROM plot_set WHERE is_sample = 1')).rows.map((r) => r.id);
      const count = async (q: string, ...a: unknown[]) => Number((await run<{ n: number }>(q, ...a)).rows[0]?.n ?? 0);
      const out: SampleRemoved = { suppliers: 0, sets: ids.length, plots: 0, links: 0, evidence: 0 };
      if (ids.length) {
        const inSets = `(${marks(ids.length)})`;
        const inPlots = `(SELECT id FROM plot WHERE plot_set_id IN ${inSets})`;
        out.evidence = await count(`SELECT COUNT(*) AS n FROM evidence WHERE plot_id IN ${inPlots}`, ...ids);
        out.links = await count(`SELECT COUNT(*) AS n FROM shipment_link WHERE plot_set_id IN ${inSets}`, ...ids);
        out.plots = await count(`SELECT COUNT(*) AS n FROM plot WHERE plot_set_id IN ${inSets}`, ...ids);
        await run(`DELETE FROM evidence WHERE plot_id IN ${inPlots}`, ...ids);
        await run(`DELETE FROM shipment_link WHERE plot_set_id IN ${inSets}`, ...ids);
        await run(`DELETE FROM plot WHERE plot_set_id IN ${inSets}`, ...ids);
        await run(`DELETE FROM plot_set_file WHERE plot_set_id IN ${inSets}`, ...ids);
        await run(`DELETE FROM plot_set WHERE id IN ${inSets}`, ...ids);
      }
      const orphan = 'FROM supplier WHERE is_sample = 1 AND id NOT IN (SELECT supplier_id FROM plot_set)';
      out.suppliers = await count(`SELECT COUNT(*) AS n ${orphan}`);
      await run(`DELETE ${orphan}`);
      return out;
    },
    async putSetting(name, value) {
      await run('INSERT INTO setting (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?, updated_at = CURRENT_TIMESTAMP(3)', name, value, value);
    },
  };
}
