// Waiting-page captures (late reveal, W1/W1h evidence): desktop 1440 (Chromium), iPhone 13 and 320 px (WebKit), EN + BM,
// after the count has ended. Also reports horizontal overflow per capture, which must be 0.
//   node scripts/shots-launch.mjs <base-url> <out-dir>
// The server must be in waiting mode (before site.publicAt, or KIT_NOW set before it).
import { chromium, webkit, devices } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "shots"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const world = JSON.parse(readFileSync(new URL("../data/world.json", import.meta.url), "utf8"));
const SETTLE_MS = world.motion.totalMs + 800; // the sweep, the count and the stamp

const targets = [
  { name: "desktop", launch: () => chromium.launch(), context: { viewport: { width: 1440, height: 900 } } },
  { name: "iphone", launch: () => webkit.launch(), context: { ...devices["iPhone 13"] } },
  { name: "w320", launch: () => webkit.launch(), context: { ...devices["iPhone 13"], viewport: { width: 320, height: 640 } } },
];
const report = [];
for (const target of targets) {
  const browser = await target.launch();
  for (const lang of ["en", "ms"]) {
    const context = await browser.newContext(target.context);
    await context.addCookies([{ name: "lang", value: lang, url: base }]);
    const page = await context.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(SETTLE_MS);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const first = join(out, `launch-${target.name}-${lang}.png`);
    await page.screenshot({ path: first });
    await page.screenshot({ path: join(out, `launch-${target.name}-${lang}-full.png`), fullPage: true });
    report.push({ target: target.name, lang, overflow });
    await context.close();
  }
  await browser.close();
}
console.log(JSON.stringify(report));
if (report.some((r) => r.overflow > 0)) process.exit(1);
