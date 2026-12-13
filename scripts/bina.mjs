// Bundles the Forge app: backend → dist/index.cjs (manifest app.package.bundler manual@2026, path dist),
// Custom UI → static/<name>/build/. Forge's built-in bundler does not follow nodenext `.js` imports or TypeScript 7.
import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);

await rm(at('dist'), { recursive: true, force: true });
await build({
  entryPoints: [at('src/index.ts')],
  outdir: at('dist'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outExtension: { '.js': '.cjs' },
  sourcemap: true,
  resolveExtensions: ['.ts', '.js', '.json'],
  logLevel: 'warning',
});

// Custom UI resources. `page` is React (jsx automatic); esbuild writes main.css beside main.js for the ADS component styles.
// files are relative to static/<name>/; the panel and admin page share page.css and the icon with the page.
const UIS = [
  { name: 'page', entry: 'src/main.tsx', files: ['index.html', 'page.css', 'icon.svg'] },
  { name: 'panel', entry: 'src/main.tsx', files: ['index.html', '../page/page.css', 'panel.css', '../page/icon.svg'] },
  { name: 'admin', entry: 'src/main.tsx', files: ['index.html', '../page/page.css', '../panel/panel.css', '../page/icon.svg'] },
];

for (const { name: ui, entry, files } of UIS) {
  const out = at('static', ui, 'build');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await build({
    entryPoints: [at('static', ui, entry)],
    outfile: path.join(out, 'main.js'),
    bundle: true,
    platform: 'browser',
    target: ['es2020', 'safari15'],
    format: 'iife',
    minify: true,
    jsx: 'automatic',
    loader: { '.svg': 'file' },
    define: { 'process.env.NODE_ENV': '"production"' },
    legalComments: 'none',
    logLevel: 'warning',
  });
  for (const f of files) await cp(at('static', ui, f), path.join(out, path.basename(f)));
}
console.log('bina ok');
