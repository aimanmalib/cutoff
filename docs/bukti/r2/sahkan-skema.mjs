// Validates Cutoff's related-work query against the live Teamwork Graph SDL.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
// GRAPHQL_FROM = any package.json whose node_modules holds graphql (Cutoff itself does not depend on it).
const require = createRequire(process.env.GRAPHQL_FROM ?? import.meta.url);
const { buildSchema, parse, validate, version } = require('graphql');
const sdl = readFileSync(process.argv[2], 'utf8');
const q = readFileSync(process.argv[3], 'utf8');
const schema = buildSchema(sdl, { assumeValidSDL: true });
const errs = validate(schema, parse(q));
console.log(`graphql ${version}; errors: ${errs.length}`);
for (const e of errs) console.log(' -', e.message);
process.exit(errs.length ? 1 : 0);
