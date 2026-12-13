// First-screen screenshots, the two sizes a judge uses: desktop 1440 (Chromium) and iPhone 13 (WebKit).
//   node scripts/shots.mjs <base-url> <out-dir> [prefix]
// Start the app first (npm run build && npm run start). Shots are viewport-sized on purpose: the first screen is the pitch.
import { chromium, webkit, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [base = "http://127.0.0.1:3000", out = "shots", prefix = "shot"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const SETTLE_MS = 4000; // one run of the hero world (site/data/world.json motion.totalMs) plus the stamp
const targets = [
  { name: "desktop", launch: () => chromium.launch(), context: { viewport: { width: 1440, height: 900 } } },
  { name: "iphone", launch: () => webkit.launch(), context: { ...devices["iPhone 13"] } },
];
const pages = [
  { name: "home", path: "/", wait: SETTLE_MS },
  { name: "try", path: "/try", run: true, wait: 2500 },
  { name: "judges", path: "/judges", wait: 500 },
];

for (const target of targets) {
  const browser = await target.launch();
  const context = await browser.newContext(target.context);
  for (const p of pages) {
    const page = await context.newPage();
    await page.goto(base + p.path, { waitUntil: "networkidle" });
    if (p.run) await page.locator("[data-run]").click(); // checks the first example
    await page.waitForTimeout(p.wait);
    const file = join(out, `${prefix}-${p.name}-${target.name}.png`);
    await page.screenshot({ path: file });
    if (p.name !== "try") await page.screenshot({ path: file.replace(".png", "-full.png"), fullPage: true });
    console.log(file);
    await page.close();
  }
  await browser.close();
}
