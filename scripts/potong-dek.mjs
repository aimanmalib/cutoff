#!/usr/bin/env node
// Cuts the deck and README pictures out of the real Jira captures in video/assets, as listed in deck/potong.json
// (PELAN J4 `potong` → video/assets/<ke>, PELAN J5 `readme` → docs/readme/<ke>, PELAN N6 `laman` → site/public/product/<ke>,
// PELAN JG5 `galeri` → docs/galeri/<ke>, the Devpost image gallery).
// Usage: node scripts/potong-dek.mjs   (writes every entry of both lists)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { decode, encode } from 'fast-png';

const root = new URL('../', import.meta.url);
const assets = new URL('video/assets/', root);

/** Crop one decoded PNG to {x, y, w, h}; channels and depth are kept. */
export function crop(png, { x, y, w, h }) {
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > png.width || y + h > png.height) {
    throw new Error(`crop ${x},${y} ${w}×${h} falls outside ${png.width}×${png.height}`);
  }
  const ch = png.channels;
  const data = new png.data.constructor(w * h * ch);
  for (let row = 0; row < h; row++) {
    const from = ((y + row) * png.width + x) * ch;
    data.set(png.data.subarray(from, from + w * ch), row * w * ch);
  }
  return { width: w, height: h, data, depth: png.depth, channels: ch };
}

/** Where each list in deck/potong.json is written, relative to the repo root. */
export const outDirs = { potong: 'video/assets/', readme: 'docs/readme/', laman: 'site/public/product/', galeri: 'docs/galeri/' };

/** @param {'potong' | 'readme' | 'laman' | 'galeri'} list */
export function cuts(list = 'potong') {
  return JSON.parse(readFileSync(new URL('deck/potong.json', root), 'utf8'))[list];
}

export function cutOne(c) {
  return crop(decode(readFileSync(new URL(c.dari, assets))), c);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [list, dir] of Object.entries(outDirs)) {
    mkdirSync(new URL(dir, root), { recursive: true });
    for (const c of cuts(list)) {
      writeFileSync(new URL(dir + c.ke, root), encode(cutOne(c)));
      console.log(`${c.dari} → ${dir}${c.ke} (${c.w}×${c.h})`);
    }
  }
}
