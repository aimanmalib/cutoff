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

for (const ui of ['hello']) {
  const out = at('static', ui, 'build');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await build({
    entryPoints: [at('static', ui, 'src/main.ts')],
    outfile: path.join(out, 'main.js'),
    bundle: true,
    platform: 'browser',
    target: ['es2020', 'safari15'],
    format: 'iife',
    minify: true,
    logLevel: 'warning',
  });
  await cp(at('static', ui, 'index.html'), path.join(out, 'index.html'));
  await cp(at('static', ui, `${ui}.css`), path.join(out, `${ui}.css`));
  await cp(at('static', ui, 'icon.svg'), path.join(out, 'icon.svg'));
}
console.log('bina ok');
