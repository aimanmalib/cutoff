// A CommonJS package's default export, whichever way the bundler hands it over. esbuild applies Node's ESM rules here
// (package.json "type": "module"), so `import X from 'cjs-pkg'` yields module.exports rather than exports.default.
export function cjsDefault<T>(mod: T | { default: T }): T {
  return mod !== null && typeof mod === 'object' && 'default' in mod ? (mod as { default: T }).default : (mod as T);
}
