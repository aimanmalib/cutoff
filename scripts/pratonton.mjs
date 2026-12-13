#!/usr/bin/env node
// Preview of the Cutoff page without a Jira login (corak Ratchet D4, own code): builds static/page against the
// @forge/bridge stand-in into .pratonton/page, bundles src/preview/server.ts, and serves both on PORT (default 4320).
//   npm run pratonton            → http://127.0.0.1:4320/?lang=ms&theme=dark&wms=down · /panel/ · /admin/
import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const out = at('.pratonton');

await rm(out, { recursive: true, force: true });
// The page at /, the shipment panel at /panel/, the admin page at /admin/ (same files bina.mjs ships).
const UIS = [
  { name: 'page', files: ['page.css', 'icon.svg'] },
  { name: 'panel', files: ['../page/page.css', 'panel.css'] },
  { name: 'admin', files: ['../page/page.css', '../panel/panel.css'] },
];
for (const ui of UIS) {
  const dir = path.join(out, ui.name);
  await mkdir(dir, { recursive: true });
  await build({
    entryPoints: [at('static', ui.name, 'src/main.tsx')],
    outfile: path.join(dir, 'main.js'),
    bundle: true,
    platform: 'browser',
    target: ['es2020', 'safari15'],
    format: 'iife',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: { '@forge/bridge': at('static/page/preview/bridge.ts') },
    minify: true,
    legalComments: 'none',
    logLevel: 'warning',
  });
  for (const f of ['index.html', ...ui.files]) await cp(at('static', ui.name, f), path.join(dir, path.basename(f)));
}
await build({
  entryPoints: [at('src/preview/server.ts')],
  outfile: path.join(out, 'server.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  logLevel: 'warning',
});
const { startPreview } = await import(pathToFileURL(path.join(out, 'server.mjs')).href);
await startPreview({ root, uiDir: out, port: Number(process.env.PORT ?? 4320), host: process.env.HOST ?? '127.0.0.1' });
