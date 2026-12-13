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
const UIS = [
  { name: 'hello', entry: 'src/main.ts', files: ['index.html', 'hello.css', 'icon.svg'] },
  { name: 'page', entry: 'src/main.tsx', files: ['index.html', 'page.css', 'icon.svg'] },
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
  for (const f of files) await cp(at('static', ui, f), path.join(out, f));
}
console.log('bina ok');
