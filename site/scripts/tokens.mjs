// Generates app/tokens.css (and the favicon app/icon.svg) from design/tokens.json (measured taste values) + kit.config.json (this entry's identity).
//   node scripts/tokens.mjs           write app/tokens.css
//   node scripts/tokens.mjs --check   exit 1 when app/tokens.css is stale (runs before every build)
// Code reads tokens; code does not store values. kit.config.json "theme": "auto" emits both palettes and follows the reader's
// device (light first, dark under prefers-color-scheme); "light" or "dark" emits that one only.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const out = join(root, "app", "tokens.css");
const iconOut = join(root, "app", "icon.svg");

const VIEW_MIN = 390; // iPhone 13 CSS width: phone sizes apply at and below this
const VIEW_MAX = 1440; // desktop sizes apply at and above this
const BODY_CONTRAST_MIN = 4.5; // WCAG AA, body text
const LARGE_CONTRAST_MIN = 3; // WCAG AA, large text and UI parts

const lum = (hex) => {
  const c = [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// sRGB mix, used only to CHECK that derived greys stay readable; the CSS itself uses color-mix().
const mix = (a, b, t) =>
  "#" + [0, 2, 4].map((i) => {
    const x = parseInt(a.slice(1).slice(i, i + 2), 16), y = parseInt(b.slice(1).slice(i, i + 2), 16);
    return Math.round(x * t + y * (1 - t)).toString(16).padStart(2, "0");
  }).join("");

const rem = (px) => `${+(px / 16).toFixed(4)}rem`;
const fluid = (a, b) => {
  if (a === b) return rem(a);
  const slope = (b - a) / (VIEW_MAX - VIEW_MIN);
  const base = a - slope * VIEW_MIN;
  return `clamp(${rem(a)}, calc(${rem(base)} + ${+(slope * 100).toFixed(4)}vw), ${rem(b)})`;
};
const fonts = (list) => list.map((f) => (f.includes(" ") ? `"${f}"` : f)).join(", ");

const QUIET = 0.06; // ink in the quiet fill
const HOVER = 0.9; // accent left in a pressed or hovered button; the rest is the lighter end of the palette, away from its dark text
const STRIP_DARK = 0.12; // ink in the event strip on a dark page: a white strip there would outshine the headline

/** One palette: its contrast checks and the variables whose value depends on it. */
function palette(theme, tokens, config) {
  const c = tokens.color[theme];
  const accent = config.accent || tokens.color.accent;
  const onAccent = [c.text, c.background].sort((x, y) => contrast(y, accent) - contrast(x, accent))[0];
  const mutedText = mix(c.text, c.background, 0.68);
  const dark = theme === "dark";
  const lighter = dark ? c.text : c.background;
  const strip = dark ? [c.text, mix(c.text, c.background, STRIP_DARK)] : [c.background, c.text];
  const checks = [
    ["text on background", contrast(c.text, c.background), BODY_CONTRAST_MIN],
    ["muted text on background", contrast(mutedText, c.background), BODY_CONTRAST_MIN],
    ["muted text on quiet fill", contrast(mutedText, mix(c.text, c.background, QUIET)), BODY_CONTRAST_MIN],
    ["text on event strip", contrast(...strip), BODY_CONTRAST_MIN],
    ["text on accent", contrast(onAccent, accent), BODY_CONTRAST_MIN],
    ["text on accent under the pointer", contrast(onAccent, mix(accent, lighter, HOVER)), BODY_CONTRAST_MIN],
    ["accent on background (large text, UI)", contrast(accent, c.background), LARGE_CONTRAST_MIN],
  ].map(([name, v, min]) => [`${theme}: ${name}`, v, min]);
  const vars = [
    `  --background: ${c.background};`,
    `  --foreground: ${c.text};`,
    `  --primary-foreground: ${onAccent}; /* ${contrast(onAccent, accent).toFixed(1)}:1 */`,
    `  --primary-hover: color-mix(in srgb, var(--primary) ${HOVER * 100}%, ${dark ? "var(--foreground)" : "var(--background)"});`,
    `  --accent: ${config.accent ? "color-mix(in oklab, var(--primary) 16%, var(--background))" : c.accentSoft};`,
    `  --border: ${c.border};`,
    `  --muted-foreground: color-mix(in srgb, var(--foreground) 68%, var(--background)); /* ${contrast(mutedText, c.background).toFixed(1)}:1 */`,
    `  --strip: ${dark ? `color-mix(in srgb, var(--foreground) ${STRIP_DARK * 100}%, var(--background))` : "var(--foreground)"};`,
    `  --strip-foreground: ${dark ? "var(--foreground)" : "var(--background)"}; /* ${contrast(...strip).toFixed(1)}:1 */`,
    // Ink is light on a dark page, and a light shadow is a glow. The frame's own line carries the depth there.
    `  --frame-shadow: ${dark ? "0 0 transparent" : "0 1.5rem 3.5rem -1.5rem color-mix(in oklab, var(--foreground) 42%, transparent)"};`,
  ];
  return { checks, vars };
}

export function build(tokens, config) {
  const themes = config.theme === "auto" ? ["light", "dark"] : [config.theme];
  const [first, second] = themes.map((theme) => palette(theme, tokens, config));
  const c = tokens.color[themes[0]]; // the icon and the share card keep the first palette
  const accent = config.accent || tokens.color.accent;
  const checks = [first, second].flatMap((p) => p?.checks ?? []);
  const failed = checks.filter(([, v, min]) => v < min);
  if (failed.length) throw new Error("contrast below floor: " + failed.map(([n, v, m]) => `${n} ${v.toFixed(2)} < ${m}`).join("; "));

  const p = tokens.size.phone, d = tokens.size.desktop;
  const geo = (a, b) => Math.sqrt(a * b); // sizes between two measured steps are derived, never picked
  const lines = [
    "/* GENERATED by scripts/tokens.mjs from design/tokens.json + kit.config.json. Do not edit by hand. */",
    `/* source sha256 ${tokens._source.sha256} */`,
    ":root {",
    `  --font-display: ${fonts(tokens.font.display)};`,
    `  --font-data: ${fonts(tokens.font.mono)};`,
    `  --size-h1: ${fluid(p.h1, d.h1)};`,
    `  --size-h2: ${fluid(p.h2, d.h2)};`,
    `  --size-h3: ${fluid(p.h3, d.h3)};`,
    `  --size-lead: ${fluid(geo(p.body, p.h3), geo(d.body, d.h3))}; /* derived: sqrt(body × h3) */`,
    `  --size-body: ${fluid(p.body, d.body)};`,
    `  --size-note: ${fluid(geo(p.body, p.small), geo(d.body, d.small))}; /* derived: sqrt(body × small) */`,
    `  --size-small: ${fluid(p.small, d.small)};`,
    `  --space-unit: ${rem(tokens.space.unit)};`,
    `  --space-section: ${rem(tokens.space.section)};`,
    `  --content-max: ${rem(tokens.space.contentMax)};`,
    `  --touch-min: ${rem(44)}; /* WCAG 2.5.5 target size */`,
    `  --radius: ${rem(config.radius)};`,
    `  --primary: ${accent};`,
    ...first.vars,
    "  --accent-foreground: var(--foreground);",
    "  --input: color-mix(in oklab, var(--foreground) 28%, var(--background));",
    "  --ring: var(--foreground);",
    "  --card: var(--background);",
    "  --card-foreground: var(--foreground);",
    "  --popover: var(--background);",
    "  --popover-foreground: var(--foreground);",
    `  --secondary: color-mix(in oklab, var(--foreground) ${QUIET * 100}%, var(--background));`,
    "  --secondary-foreground: var(--foreground);",
    "  --muted: color-mix(in oklab, var(--foreground) 4%, var(--background));",
    "  --destructive: var(--primary);",
    "  --frame: var(--foreground);",
    `  color-scheme: ${themes.join(" ")};`,
    "}",
    ...(second ? ["@media (prefers-color-scheme: dark) {", "  :root {", ...second.vars.map((line) => `  ${line}`), "  }", "}"] : []),
  ];
  // The favicon cannot read CSS variables, so it is generated from the same values.
  // Cutoff's mark: four 10 m map pixels, one of them flagged. It is the product's world (a plot counted pixel by pixel).
  const cell = (x, y, fill) => `<rect x="${x}" y="${y}" width="8" height="8" rx="1" fill="${fill}"/>`;
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${c.background}"/>${cell(3, 3, c.text)}${cell(13, 3, accent)}${cell(3, 13, c.text)}${cell(13, 13, c.text)}</svg>\n`;
  return { css: lines.join("\n") + "\n", icon, checks };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { css, icon, checks } = build(read("design/tokens.json"), read("kit.config.json"));
  if (process.argv.includes("--check")) {
    const same = [[out, css], [iconOut, icon]].every(([file, text]) => existsSync(file) && readFileSync(file, "utf8") === text);
    if (!same) {
      console.error("app/tokens.css or app/icon.svg is stale. Run: npm run tokens");
      process.exit(1);
    }
  } else {
    writeFileSync(out, css);
    writeFileSync(iconOut, icon);
    for (const [name, v, min] of checks) console.log(`${v.toFixed(2)}:1  (floor ${min})  ${name}`);
    console.log("wrote app/tokens.css and app/icon.svg");
  }
}
