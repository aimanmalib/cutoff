// Which files a manifest resource must contain (used by scripts/semak-manifest.mjs, tested in tests/manifest-resources.test.ts).
// Every file referenced as `resource:<key>;<file>` (icons, the Rovo agent prompt) must exist, and a resource that a
// module renders as Custom UI (`resource: <key>`) must also have a built index.html. A resource used only through
// file references (static/agent holds prompt.txt alone) needs no index.html.
export function resourceFiles(manifestText, key) {
  const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const files = [...manifestText.matchAll(new RegExp(`resource:${k};([^\\s'"]+)`, 'g'))].map((m) => m[1]);
  const customUi = new RegExp(`^\\s*resource:\\s+['"]?${k}['"]?\\s*$`, 'm').test(manifestText);
  if (customUi || !files.length) files.unshift('index.html');
  return [...new Set(files)];
}
