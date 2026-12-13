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

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

export async function startPreview(opts: { root: string; pageDir: string; port: number; host?: string }): Promise<void> {
  const tile = recordedTile(new Uint8Array(await readFile(path.join(opts.root, 'tests/fixtures/jrc-gfc2020v4-tai-1024.png'))), probe.bbox);
  const base = `http://${opts.host ?? '127.0.0.1'}:${opts.port}`;
  const screening = { ...parseScreeningRules(rules.screening), wmsUrl: `${base}/wms` };
  const cache = memoryScreeningCache();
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
      if (body.functionKey !== 'screen') return send(res, 404, 'application/json', JSON.stringify({ error: 'unknown function' }));
      const reply = await screenOne(body.payload, deps(req.headers['x-pratonton-wms'] === 'down'));
      return send(res, 200, 'application/json', JSON.stringify(reply));
    }
    if (url.pathname === '/wms') {
      const body = png(url.toString());
      return body ? send(res, 200, 'image/png', body) : send(res, 400, 'text/plain', 'bad GetMap');
    }
    const file = path.normalize(url.pathname === '/' ? '/index.html' : url.pathname);
    const full = path.join(opts.pageDir, file);
    if (!full.startsWith(opts.pageDir)) return send(res, 403, 'text/plain', 'forbidden');
    try {
      send(res, 200, TYPES[path.extname(full)] ?? 'application/octet-stream', await readFile(full));
    } catch {
      send(res, 404, 'text/plain', 'not found');
    }
  }
  await new Promise<void>((resolve) => server.listen(opts.port, opts.host ?? '127.0.0.1', resolve));
  console.log(`pratonton: ${base}/  (?lang=ms · ?theme=dark · ?wms=down)`);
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
