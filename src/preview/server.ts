// Preview server for the Cutoff page (npm run pratonton → http://127.0.0.1:4320/). Serves the page built against the
// @forge/bridge stand-in and answers invoke() with the REAL resolver code (src/page-api.ts): only the JRC map is replaced
// by the recorded tile (fake-wms.ts) and the SQL cache by memory. Header x-pratonton-wms: down makes the map fail.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import rules from '../../config/rules.json' with { type: 'json' };
import sources from '../../config/sources.json' with { type: 'json' };
import probe from '../../config/p0-probe.json' with { type: 'json' };
import { screenOne, type PageDeps } from '../page-api.js';
import { parseScreeningRules } from '../screening/rules.js';
import { memoryScreeningCache } from '../storage/screening-cache.js';
import type { FetchLike } from '../screening/tile.js';
import { readGetMap, recordedTile, renderGetMap } from './fake-wms.js';
import * as shipment from '../shipment-api.js';
import { shipmentConfig } from '../shipment-config.js';
import { taskText } from '../follow-up-text.js';
import { memoryShipmentStore } from '../storage/memory-store.js';
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import sampleData from '../../data/sample.json' with { type: 'json' };
import { SAMPLE_FUNCTIONS, type SampleDeps, type SampleJira } from '../sample-api.js';
import type { SampleData } from '../sample/types.js';
import { liveScreen, sampleIssueText } from '../sample-text.js';


const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const PREVIEW_USER = 'preview-user';

export async function startPreview(opts: { root: string; uiDir: string; port: number; host?: string }): Promise<void> {
  const tile = recordedTile(new Uint8Array(await readFile(path.join(opts.root, 'tests/fixtures/jrc-gfc2020v4-tai-1024.png'))), probe.bbox);
  const base = `http://${opts.host ?? '127.0.0.1'}:${opts.port}`;
  const screening = { ...parseScreeningRules(rules.screening), wmsUrl: `${base}/wms` };
  const cache = memoryScreeningCache();
  // Each ?site= is its own Jira site with its own storage, so e2e tests that load and remove the sample do not meet.
  const sites = new Map<string, { ship: shipment.ShipmentDeps; jira: ReturnType<typeof previewJira> }>();
  const siteOf = (name: string) => {
    let site = sites.get(name);
    if (!site) {
      let taskNo = 100;
      site = {
        ship: {
          store: memoryShipmentStore(),
          config: shipmentConfig(`${base}/wms`),
          taskText,
          createSubtasks: async (_key, tasks) => tasks.map(() => `CUT-${++taskNo}`),
          // Jira gives display names; the preview has one signed-in user and no directory.
          people: async (ids) => Object.fromEntries(ids.filter((id) => id === PREVIEW_USER).map((id) => [id, 'Preview user'])),
        },
        jira: previewJira(),
      };
      sites.set(name, site);
    }
    return site;
  };
  const sampleDeps = (name: string, cut: string, down: boolean): SampleDeps => {
    const site = siteOf(name);
    return {
      store: site.ship.store,
      data: sampleData as unknown as SampleData,
      project: sampleConfig.project,
      wmsUrl: rules.screening.wmsUrl,
      imagePrefix: `${base}/wms`,
      issueText: sampleIssueText,
      jira: site.jira.as(cut === 'forbidden'),
      screen: liveScreen(async () => deps(down)),
    };
  };
  // The preview user is signed in; the panel sits on work item CUT-<issue> (?issue=, default 10001 → CUT-1). Forge
  // passes these in the resolver context; e2e tests give each test its own work item.
  const callerOf = (moduleKey: string, issue: string): shipment.Caller => {
    const id = /^\d{1,12}$/.test(issue) ? issue : '10001';
    const onPanel = moduleKey === 'cutoff-shipment-panel';
    return { accountId: PREVIEW_USER, moduleKey, issueId: onPanel ? id : null, issueKey: onPanel ? `CUT-${Number(id) - 10000}` : null, locale: 'en_US' };
  };
  const png = (url: string) => {
    const req = readGetMap(url);
    return req ? renderGetMap(tile, req) : null;
  };

  const deps = (down: boolean): PageDeps => {
    const fetch: FetchLike = async (url) => {
      const body = down ? null : png(url);
      return { status: body ? 200 : 503, arrayBuffer: async () => (body ? body.slice().buffer : new ArrayBuffer(0)) };
    };
    return {
      rules: screening,
      point: { defaultHa: rules.geometry.point.defaultHa, areaProperty: rules.geometry.point.areaProperty },
      metresPerDegree: rules.geometry.metresPerDegree,
      notice: sources.screening.notice,
      maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
      fetch,
      // A failing map must not be answered from the cache of an earlier good run.
      ...(down ? {} : { cache }),
    };
  };

  const server = createServer((req, res) => void handle(req, res).catch((err) => send(res, 500, 'text/plain', String(err))));
  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', base);
    if (req.method === 'POST' && url.pathname === '/__invoke') {
      const body = JSON.parse(await text(req)) as { functionKey?: string; payload?: unknown };
      const key = body.functionKey ?? '';
      if (key === 'screen') return send(res, 200, 'application/json', JSON.stringify(await screenOne(body.payload, deps(req.headers['x-pratonton-wms'] === 'down'))));
      if (key === 'hello') return send(res, 200, 'application/json', JSON.stringify({ app: 'cutoff', preview: true }));
      const module = String(req.headers['x-pratonton-module'] ?? 'cutoff-page');
      const caller = callerOf(module, String(req.headers['x-pratonton-issue'] ?? '10001'));
      const site = /^[a-z0-9-]{0,24}$/.test(String(req.headers['x-pratonton-site'] ?? '')) ? String(req.headers['x-pratonton-site'] ?? '') : '';
      const sampleFn = SAMPLE_FUNCTIONS[key];
      if (sampleFn) {
        const d = sampleDeps(site, String(req.headers['x-pratonton-cut'] ?? ''), req.headers['x-pratonton-wms'] === 'down');
        return send(res, 200, 'application/json', JSON.stringify(await shipment.answer(sampleFn)(body.payload, caller, d)));
      }
      const fn = shipment.SHIPMENT_FUNCTIONS[key]; // real shipment code over memory storage
      if (!fn) return send(res, 404, 'application/json', JSON.stringify({ error: 'unknown function' }));
      return send(res, 200, 'application/json', JSON.stringify(await shipment.answer(fn)(body.payload, caller, siteOf(site).ship)));
    }
    if (url.pathname === '/wms') {
      const body = png(url.toString());
      return body ? send(res, 200, 'image/png', body) : send(res, 400, 'text/plain', 'bad GetMap');
    }
    const ui = /^\/(panel|admin)\//.exec(url.pathname)?.[1] ?? 'page';
    const rest = ui === 'page' ? url.pathname : url.pathname.slice(ui.length + 1);
    const dir = path.join(opts.uiDir, ui);
    const full = path.join(dir, path.normalize(rest === '/' ? '/index.html' : rest));
    if (!full.startsWith(dir)) return send(res, 403, 'text/plain', 'forbidden');
    try {
      send(res, 200, TYPES[path.extname(full)] ?? 'application/octet-stream', await readFile(full));
    } catch {
      send(res, 404, 'text/plain', 'not found');
    }
  }
  await new Promise<void>((resolve) => server.listen(opts.port, opts.host ?? '127.0.0.1', resolve));
  console.log(`pratonton: ${base}/  ${base}/panel/  ${base}/admin/  (?lang=ms · ?theme=dark · ?wms=down)`);
}

/** Stand-in Jira for the sample: projects and work items in memory; `forbidden` = a user who may not create projects. */
function previewJira() {
  const projects = new Map<string, { id: string; key: string; name: string }>([['OPS', { id: '10300', key: 'OPS', name: 'Operations' }]]);
  const issues = new Map<string, string>();
  let next = 10100;
  const as = (forbidden: boolean): SampleJira => ({
    findProject: async (key) => {
      const p = projects.get(key);
      return p ? { id: p.id, key: p.key } : null;
    },
    createProject: async (key, name) => {
      if (forbidden) return 'forbidden';
      projects.set(key, { id: '10200', key, name });
      return { id: '10200', key };
    },
    projects: async () => [...projects.values()].map(({ key, name }) => ({ key, name })),
    createIssues: async (projectId, items) => {
      const key = [...projects.values()].find((p) => p.id === projectId)?.key ?? 'CUT';
      return items.map(() => {
        const id = String(++next);
        issues.set(id, `${key}-${next - 10000}`);
        return { id, key: issues.get(id)! };
      });
    },
    deleteIssue: async (id) => issues.delete(id) || true,
    deleteProject: async (key) => projects.delete(key) || true,
  });
  return { as };
}

function send(res: ServerResponse, status: number, type: string, body: string | Uint8Array): void {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

function text(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    req.on('data', (c: Buffer) => parts.push(c));
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
  });
}
