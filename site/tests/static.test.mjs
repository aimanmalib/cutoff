// Static floor, no browser needed: `npm test`.
//  1. No colour or size literal outside the generated token files.
//  2. Every language has exactly the same message keys.
//  3. Every t("literal.key") in the code exists.
//  4. Animation only moves transform and opacity (animated blur / backdrop-filter crashes WebKit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../scripts/tokens.mjs";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const GENERATED = new Set(["app/tokens.css", "app/icon.svg"]);
const walk = (dir) =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
  });
const sources = ["app", "components", "lib"].flatMap(walk).filter((f) => /\.(tsx?|css)$/.test(f) && !GENERATED.has(f));
const json = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const keys = (node, prefix = "") =>
  Object.entries(node).flatMap(([k, v]) => (typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`)));

test("no colour or size literal outside tokens", () => {
  const rules = [
    [/#[0-9a-fA-F]{3,8}\b(?![\w-])/, "hex colour"],
    [/\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(\s*[\d.]/, "colour function with literal channels"],
    [/(?<![\w.-])\d*\.?\d+(?:px|rem)\b/, "px/rem literal"],
    [/\b(?:bg|text|border|ring|fill|stroke|outline|shadow|from|to|via)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/, "Tailwind palette colour (not a token)"],
    [/\btext-(?:2xl|4xl|5xl|6xl|8xl|9xl)\b/, "type size outside the scale"],
  ];
  const found = [];
  for (const file of sources) {
    readFileSync(join(root, file), "utf8").split("\n").forEach((line, i) => {
      const code = line.replace(/\/\/.*$|\/\*.*?\*\//g, ""); // comments may mention values
      for (const [pattern, name] of rules) if (pattern.test(code)) found.push(`${file}:${i + 1} ${name}: ${line.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(found, []);
});

test("tokens.css and icon.svg match their sources", () => {
  const { css, icon } = build(json("design/tokens.json"), json("kit.config.json"));
  assert.equal(readFileSync(join(root, "app/tokens.css"), "utf8"), css, "run: npm run tokens");
  assert.equal(readFileSync(join(root, "app/icon.svg"), "utf8"), icon, "run: npm run tokens");
});

test("both palettes ship: dark values under prefers-color-scheme, every contrast check run on each", () => {
  const tokens = json("design/tokens.json");
  const { css, checks } = build(tokens, json("kit.config.json"));
  const shipped = readFileSync(join(root, "app/tokens.css"), "utf8");
  assert.match(shipped, /color-scheme: light dark;/);
  const [light, dark] = shipped.split("@media (prefers-color-scheme: dark)");
  assert.ok(dark, "tokens.css has a dark block");
  for (const [block, palette] of [[light, tokens.color.light], [dark, tokens.color.dark]]) {
    assert.ok(block.includes(`--background: ${palette.background};`) && block.includes(`--foreground: ${palette.text};`) && block.includes(`--border: ${palette.border};`));
  }
  const names = (theme) => checks.filter(([n]) => n.startsWith(`${theme}: `)).map(([n]) => n.slice(theme.length + 2));
  assert.ok(names("light").length > 0);
  assert.deepEqual(names("dark"), names("light"));
  // A dark palette that cannot be read stops the build, like a light one.
  const faded = structuredClone(tokens);
  faded.color.dark.text = faded.color.dark.border;
  assert.throws(() => build(faded, json("kit.config.json")), /dark: text on background/);
  assert.equal(css.includes("prefers-color-scheme"), true);
  assert.equal(build(tokens, { ...json("kit.config.json"), theme: "light" }).css.includes("prefers-color-scheme"), false);
});

test("every language has the same message keys", () => {
  const config = json("kit.config.json");
  const base = keys(json(`messages/${config.defaultLocale}.json`)).sort();
  for (const locale of config.locales) {
    assert.deepEqual(keys(json(`messages/${locale}.json`)).sort(), base, `messages/${locale}.json differs from ${config.defaultLocale}`);
  }
  assert.ok(config.locales.length >= 2, "ship at least two languages");
});

test("every literal t() key exists", () => {
  const known = new Set(keys(json("messages/en.json")));
  const missing = [];
  for (const file of sources.filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"))) {
    const text = readFileSync(join(root, file), "utf8");
    for (const match of text.matchAll(/\bt\(\s*"([\w.]+)"/g)) if (!known.has(match[1])) missing.push(`${file}: ${match[1]}`);
  }
  assert.deepEqual(missing, []);
});

test("no visible text is hard-coded in pages and kit components", () => {
  // JSX text nodes with two or more words. Labels in /dev (state names for developers) are the one exception.
  const found = [];
  for (const file of sources.filter((f) => f.endsWith(".tsx") && !f.includes("gallery"))) {
    readFileSync(join(root, file), "utf8").split("\n").forEach((line, i) => {
      const m = line.match(/>\s*([A-Z][a-z]+(?: [A-Za-z]+)+[.!?]?)\s*</);
      if (m) found.push(`${file}:${i + 1} ${m[1]}`);
    });
  }
  assert.deepEqual(found, []);
});

test("animation moves transform and opacity only", () => {
  const found = [];
  for (const file of sources) {
    const text = readFileSync(join(root, file), "utf8");
    if (/backdrop-filter|backdrop-blur|\bblur-|filter:\s*blur|filter:\s*"blur/.test(text)) found.push(`${file}: blur / backdrop-filter`);
    for (const m of text.matchAll(/(?:animate|initial|exit|whileHover|whileTap)=\{\{([^}]*)\}\}/g)) {
      const props = [...m[1].matchAll(/(?<![\w.])([A-Za-z_]\w*)\s*:/g)].map((p) => p[1]);
      const bad = props.filter((p) => !["opacity", "scale", "scaleX", "scaleY", "rotate", "x", "y"].includes(p));
      if (bad.length) found.push(`${file}: animates ${bad.join(", ")}`);
    }
  }
  assert.deepEqual(found, []);
});

test("robots.txt does not hide the share card or the icons from preview bots", () => {
  // `Disallow: /og` is a PREFIX: it also blocks /og.png, and chat apps then show no preview.
  const robots = readFileSync(join(root, "app/robots.ts"), "utf8");
  const disallowed = [...robots.matchAll(/disallow:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
  assert.ok(disallowed.length > 0, "robots.ts lists what it disallows");
  for (const asset of ["/og.png", "/icon.svg", "/apple-icon.png", "/fonts/"]) {
    for (const prefix of disallowed) assert.ok(!asset.startsWith(prefix), `Disallow: ${prefix} blocks ${asset}`);
  }
});

test("generated files are listed and reproducible", () => {
  for (const file of GENERATED) assert.ok(statSync(join(root, file)).size > 0, relative(root, file));
});

test("late reveal: every page of the site checks the gate itself (a layout alone leaves the page in the response data)", () => {
  const pages = walk("app/(site)").filter((f) => f.endsWith("page.tsx"));
  assert.ok(pages.length > 0);
  for (const page of pages) assert.match(readFileSync(join(root, page), "utf8"), /if \(await isWaiting\(\)\) return null;/, page);
});

test("deploy checks only pages that exist: a removed page in ALIVE_PATHS rolls back a good release", () => {
  const line = readFileSync(join(root, "deploy/site.env.example"), "utf8").match(/^ALIVE_PATHS="([^"]*)"$/m);
  assert.ok(line, "ALIVE_PATHS is set");
  for (const path of line[1].split(" ").filter(Boolean)) {
    assert.ok(existsSync(join(root, "app/(site)", path, "page.tsx")), `${path} has no page`);
  }
});

test("late reveal: no client component reaches kit.config.json, messages/ or data/try.json (its script is public before the reveal)", () => {
  const CLOSED = /^(kit\.config\.json|messages\/.*|data\/try\.json)$/;
  const resolve = (from, spec) => {
    const path = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? join(dirname(from), spec) : null;
    return path && ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => path + end).find((p) => existsSync(join(root, p)) && statSync(join(root, p)).isFile());
  };
  // Type-only imports are erased by the compiler and bring nothing along.
  const importsOf = (file) =>
    [...readFileSync(join(root, file), "utf8").matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']/g)]
      .map((m) => resolve(file, m[1] ?? m[2]))
      .filter(Boolean);
  const clients = sources.filter((f) => /^\s*["']use client["']/.test(readFileSync(join(root, f), "utf8")));
  assert.ok(clients.length > 0);
  const found = [];
  for (const client of clients) {
    const seen = new Set();
    const visit = (file, trail) => {
      if (seen.has(file)) return;
      seen.add(file);
      if (CLOSED.test(file)) return void found.push([...trail, file].join(" > "));
      if (/\.tsx?$/.test(file)) for (const next of importsOf(file)) visit(next, [...trail, file]);
    };
    visit(client, []);
  }
  assert.deepEqual(found, []);
});
