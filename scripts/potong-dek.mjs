#!/usr/bin/env node
// Cuts the deck pictures out of the real Jira captures in video/assets, as listed in deck/potong.json (PELAN J4).
// Usage: node scripts/potong-dek.mjs   (writes video/assets/<ke> for every entry)
import { readFileSync, writeFileSync } from 'node:fs';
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

export function cuts() {
  return JSON.parse(readFileSync(new URL('deck/potong.json', root), 'utf8')).potong;
}

export function cutOne(c) {
  return crop(decode(readFileSync(new URL(c.dari, assets))), c);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const c of cuts()) {
    writeFileSync(new URL(c.ke, assets), encode(cutOne(c)));
    console.log(`${c.dari} → ${c.ke} (${c.w}×${c.h})`);
  }
}
