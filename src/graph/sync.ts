// Teamwork Graph sync (PRD §5.6, docs/CONNECTOR.md). Pure over a GraphClient (src/index.ts wires @forge/teamwork-graph)
// and the ShipmentStore. Nothing here may break the user's action: callers use graphNotifier(), which logs and swallows.
// No connection id stored (an org admin has not connected the connector) = nothing is sent.
import { decide, decisionRules, type DecisionSet } from '../../engine/index.js';
import { settingsOf, type ShipmentConfig } from '../shipment-api.js';
import type { ShipmentStore } from '../storage/shipment-store.js';
import { externalId, setDocument, type GraphConfig, type GraphDocument, type GraphStrings } from './document.js';

/** The two @forge/teamwork-graph calls Cutoff makes (same request and response shapes). */
export interface GraphClient {
  setObjects(req: { objects: GraphDocument[]; connectionId: string }): Promise<{
    success: boolean;
    results?: { accepted?: unknown[]; rejected?: { key: unknown; errors: { message: string; key: string }[] }[] };
    error?: string;
  }>;
  deleteObjectsByExternalId(req: { objectType: string; externalIds: string[]; connectionId: string }): Promise<{ success: boolean; error?: string }>;
}

export interface GraphDeps {
  store: ShipmentStore;
  shipment: ShipmentConfig;
  config: GraphConfig;
  strings: GraphStrings;
  client: GraphClient;
  /** Link every document opens (the Cutoff page in Jira); null = unknown, nothing is sent. */
  pageUrl: () => Promise<string | null>;
  now?: () => Date;
}

export interface SyncResult {
  connected: boolean;
  sent: number;
  rejected: number;
  removed: number;
  errors: string[];
}

const empty = (connected: boolean): SyncResult => ({ connected, sent: 0, rejected: 0, removed: 0, errors: [] });

export async function connectionOf(deps: Pick<GraphDeps, 'store' | 'config'>): Promise<string | null> {
  return (await deps.store.getSettings())[deps.config.connectionSetting] || null;
}

/** Set ids «Load sample» stored (settings row `sample`, src/sample-api.ts). */
function sampleIds(settings: Record<string, string>): Set<string> {
  try {
    return new Set((JSON.parse(settings.sample || '{}') as { setIds?: string[] }).setIds ?? []);
  } catch {
    return new Set();
  }
}

/** Builds the documents for the given ready sets: one decision per set, on its own. */
export async function documentsFor(setIds: readonly string[], deps: GraphDeps, url: string): Promise<GraphDocument[]> {
  const sets = (await deps.store.getSets(setIds)).filter((s) => s.status === 'ready');
  if (sets.length === 0) return [];
  const ids = sets.map((s) => s.id);
  const [findings, plots, settings] = await Promise.all([deps.store.setFindings(ids), deps.store.getPlots(ids), deps.store.getSettings()]);
  const evidence = await deps.store.evidence(plots.map((p) => p.id));
  const rules = decisionRules(deps.shipment.decision, settingsOf(settings, deps.shipment).evidenceSharePct);
  const samples = sampleIds(settings);
  const now = (deps.now ?? (() => new Date()))();
  return sets.map((set) => {
    const own = plots.filter((p) => p.setId === set.id);
    const input: DecisionSet = {
      id: set.id,
      label: set.supplier,
      findings: findings.get(set.id) ?? [],
      plots: own.map((p) => ({ id: p.id, index: p.index, label: p.label, findings: p.findings, screening: p.screening, evidence: evidence.filter((e) => e.plotId === p.id) })),
    };
    const facts = {
      set,
      isSample: samples.has(set.id),
      areaHa: own.reduce((n, p) => n + (p.areaHa ?? 0), 0),
      screened: own.filter((p) => p.screening?.status === 'done').length,
      decision: decide([input], rules),
    };
    return setDocument(facts, { url, strings: deps.strings, config: deps.config, now });
  });
}

const chunks = <T>(xs: readonly T[], n: number): T[][] => {
  const size = Math.max(1, Math.min(100, Math.floor(n)));
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out;
};

/** Sends (creates or replaces) the documents of these sets. */
export async function syncSets(setIds: readonly string[], deps: GraphDeps): Promise<SyncResult> {
  const connectionId = await connectionOf(deps);
  if (!connectionId) return empty(false);
  const out = empty(true);
  if (setIds.length === 0) return out;
  const url = await deps.pageUrl();
  if (!url) return { ...out, errors: ['the Cutoff page link is not known'] };
  for (const objects of chunks(await documentsFor(setIds, deps, url), deps.config.batch)) {
    const r = await deps.client.setObjects({ objects, connectionId });
    const rejected = r.results?.rejected ?? [];
    if (!r.success) out.errors.push(r.error ?? 'setObjects failed');
    out.rejected += rejected.length;
    out.sent += r.success ? objects.length - rejected.length : 0;
    for (const x of rejected) out.errors.push(...x.errors.map((e) => `${e.key}: ${e.message}`));
  }
  return out;
}

/** Deletes the documents of these sets (mirror: removing the sample removes its graph objects). */
export async function removeSets(setIds: readonly string[], deps: GraphDeps): Promise<SyncResult> {
  const connectionId = await connectionOf(deps);
  if (!connectionId) return empty(false);
  const out = empty(true);
  for (const ids of chunks(setIds, deps.config.batch)) {
    const r = await deps.client.deleteObjectsByExternalId({ objectType: deps.config.objectType, externalIds: ids.map((id) => externalId(id, deps.config)), connectionId });
    if (r.success) out.removed += ids.length;
    else out.errors.push(r.error ?? 'deleteObjectsByExternalId failed');
  }
  return out;
}

/** Sends the most recent ready sets (config graph.fullSyncSets): on connect, and after an admin setting changes every verdict. */
export async function syncRecent(deps: GraphDeps): Promise<SyncResult> {
  if (!(await connectionOf(deps))) return empty(false);
  const recent = await deps.store.listSets(deps.config.fullSyncSets);
  return syncSets(
    recent.filter((s) => s.status === 'ready').map((s) => s.id),
    deps,
  );
}

export interface ConnectionEvent {
  action: 'CREATED' | 'UPDATED' | 'DELETED';
  connectionId: string;
  name?: string;
}

/** datasource.onConnectionChange: remember (or forget) the connection; on connect, send what exists. */
export async function onConnectionChange(event: unknown, deps: GraphDeps): Promise<{ action: string | null; sync: SyncResult | null }> {
  const e = (event ?? {}) as Partial<ConnectionEvent>;
  const action = typeof e.action === 'string' ? e.action : null;
  if (action === 'DELETED') {
    // Atlassian removes the connection's objects itself; Cutoff only stops sending.
    await deps.store.putSetting(deps.config.connectionSetting, '');
    return { action, sync: null };
  }
  if ((action === 'CREATED' || action === 'UPDATED') && typeof e.connectionId === 'string' && e.connectionId) {
    await deps.store.putSetting(deps.config.connectionSetting, e.connectionId);
    return { action, sync: await syncRecent(deps) };
  }
  return { action, sync: null };
}

/** What the resolvers call after a set changes. Never throws: a graph failure is logged, the user's action stands. */
export interface GraphNotifier {
  changed(setIds: readonly string[]): Promise<void>;
  removed(setIds: readonly string[]): Promise<void>;
  all(): Promise<void>;
}

export function graphNotifier(deps: () => GraphDeps, log: (event: string, detail: unknown) => void): GraphNotifier {
  const guard = async (event: string, run: () => Promise<SyncResult>) => {
    try {
      const r = await run();
      if (r.connected) log(event, r);
    } catch (err) {
      log(event, { error: err instanceof Error ? err.message : String(err) });
    }
  };
  return {
    changed: (ids) => guard('graph.sync', () => syncSets(ids, deps())),
    removed: (ids) => guard('graph.remove', () => removeSets(ids, deps())),
    all: () => guard('graph.sync', () => syncRecent(deps())),
  };
}
