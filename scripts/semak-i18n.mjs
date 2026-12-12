#!/usr/bin/env node
// Language-file gate (owner rule 1: English + Malay from day one).
// Every locales/<lang>.json must exist for each required language, flatten to the SAME key set as en.json, hold only
// non-empty strings, and use the same {placeholder} names per key. Exit 1 with one line per problem.
//   node scripts/semak-i18n.mjs [locales-dir]
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED = ['en', 'ms'];
const dir = process.argv[2] ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../locales');

const leaves = (node, prefix = '') =>
  Object.entries(node).flatMap(([key, value]) => {
    const id = prefix ? `${prefix}.${key}` : key;
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? leaves(value, id) : [[id, value]];
  });
const slots = (text) => Array.from(new Set(text.match(/\{[A-Za-z_][\w]*\}/g) ?? [])).sort().join(' ');

const problems = [];
const catalogues = {};
for (const file of (await readdir(dir)).filter((f) => f.endsWith('.json')).sort()) {
  const lang = file.slice(0, -'.json'.length);
  try {
    catalogues[lang] = Object.fromEntries(leaves(JSON.parse(await readFile(path.join(dir, file), 'utf8'))));
  } catch (err) {
    problems.push(`${file}: unreadable JSON (${err.message})`);
  }
}
for (const lang of REQUIRED) if (!(lang in catalogues) && !problems.some((p) => p.startsWith(`${lang}.json`))) problems.push(`${lang}.json missing`);

const reference = catalogues.en ?? {};
for (const [lang, entries] of Object.entries(catalogues)) {
  for (const key of Object.keys(reference)) if (!(key in entries)) problems.push(`${lang}: missing key ${key}`);
  for (const [key, value] of Object.entries(entries)) {
    if (!(key in reference)) problems.push(`${lang}: key ${key} not in en.json`);
    else if (typeof value !== 'string' || value.trim() === '') problems.push(`${lang}: ${key} must be a non-empty string`);
    else if (typeof reference[key] === 'string' && slots(value) !== slots(reference[key])) problems.push(`${lang}: ${key} placeholders differ from en`);
  }
}

if (problems.length > 0) {
  console.error(`i18n check FAILED (${problems.length})\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`i18n check ok: ${Object.keys(catalogues).length} languages, ${Object.keys(reference).length} keys`);
