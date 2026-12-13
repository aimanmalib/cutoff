// One Teamwork Graph `atlassian:document` per plot set (PRD §5.6, docs/CONNECTOR.md). Pure: no Forge import.
// The document carries the set's summary only: supplier, commodity, country, plot count, total area, the set's own
// verdict and dates. It never carries coordinates, plot labels (a label can be a farmer's name), evidence notes or
// Atlassian account ids — tests/graph/document.test.ts holds that line.
import type { Decision, ShipmentOutcome } from '../../engine/index.js';
import type { SetSummary } from '../storage/shipment-store.js';

/** locales/<lang>.json → graph. */
export interface GraphStrings {
  title: string;
  description: string;
  lines: { heading: string; facts: string; period: string; periodNone: string; verdict: string; forest: string; saved: string; sample: string };
  outcome: Record<ShipmentOutcome, string>;
}

/** config/rules.json → graph. */
export interface GraphConfig {
  connectorKey: string;
  objectType: string;
  idPrefix: string;
  batch: number;
  fullSyncSets: number;
  locale: string;
  connectionSetting: string;
}

/** What the document says about one set; built by src/graph/sync.ts from storage and engine/decision.ts. */
export interface SetFacts {
  set: SetSummary;
  isSample: boolean;
  /** Sum of the plots' area in hectares (points count their declared or default area). */
  areaHa: number;
  /** Plots screened against the 2020 map with an answer. */
  screened: number;
  decision: Decision;
}

/** Shape accepted by @forge/teamwork-graph setObjects for `atlassian:document` (types/objects/document.d.ts). */
export interface GraphDocument {
  schemaVersion: '1.0';
  id: string;
  updateSequenceNumber: number;
  displayName: string;
  description: string;
  url: string;
  createdAt: string;
  lastUpdatedAt: string;
  permissions: { accessControls: { principals: { type: 'ATLASSIAN_WORKSPACE' }[] }[] }[];
  'atlassian:document': {
    type: { category: 'DOCUMENT'; mimeType: 'text/plain' };
    content: { mimeType: 'text/plain'; text: string };
    labels: string[];
  };
}

const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));
const hectares = (n: number) => (Math.round(n * 100) / 100).toString();

export const externalId = (setId: string, cfg: Pick<GraphConfig, 'idPrefix'>) => `${cfg.idPrefix}${setId}`;

export function setDocument(facts: SetFacts, ctx: { url: string; strings: GraphStrings; config: GraphConfig; now: Date }): GraphDocument {
  const { set, decision } = facts;
  const s = ctx.strings;
  const outcome = s.outcome[decision.outcome];
  const count = (o: string) => decision.reasons.filter((r) => r.outcome === o).length;
  const open = decision.reasons.filter((r) => r.code === 'forestNoEvidence').length;
  const p = { supplier: set.supplier, commodity: set.commodity, country: set.country, plots: set.plotCount, outcome };
  const lines = [
    fill(s.lines.heading, p),
    fill(s.lines.facts, { ...p, area: hectares(facts.areaHa) }),
    set.periodStart || set.periodEnd ? fill(s.lines.period, { start: set.periodStart ?? '…', end: set.periodEnd ?? '…' }) : s.lines.periodNone,
    fill(s.lines.verdict, { outcome, blocked: count('blocked'), review: count('review') }),
    fill(s.lines.forest, { screened: facts.screened, plots: set.plotCount, evidenced: decision.evidenced, open }),
    fill(s.lines.saved, { date: set.createdAt.slice(0, 10) }),
  ];
  if (facts.isSample) lines.push(s.lines.sample);
  const now = ctx.now.toISOString();
  return {
    schemaVersion: '1.0',
    id: externalId(set.id, ctx.config),
    updateSequenceNumber: ctx.now.getTime(),
    displayName: fill(s.title, p).slice(0, 255),
    description: fill(s.description, p).slice(0, 255),
    url: ctx.url,
    createdAt: set.createdAt,
    lastUpdatedAt: now,
    // replicatesPermissions false: every user of the site may find it (docs/CONNECTOR.md «Permissions»).
    permissions: [{ accessControls: [{ principals: [{ type: 'ATLASSIAN_WORKSPACE' }] }] }],
    'atlassian:document': {
      type: { category: 'DOCUMENT', mimeType: 'text/plain' },
      content: { mimeType: 'text/plain', text: lines.join('\n') },
      labels: ['cutoff', decision.outcome, set.commodity.replace(/\s+/g, '-')],
    },
  };
}

/** Global page of this app: https://<site>/jira/apps/<app id>/<environment id> (the link Rovo Search opens). */
export function appPageUrl(baseUrl: string, appId: string, environmentId: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/jira/apps/${appId}/${environmentId}`;
}
