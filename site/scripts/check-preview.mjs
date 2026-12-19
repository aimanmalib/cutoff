// The deployed site behind its preview link: walks the judge path on the live host and keeps the pictures (PELAN C13h).
//   node scripts/check-preview.mjs <base-url> <out-dir> [waiting]   ("waiting" = only the public scan, no browser)
// The token is read from deploy/preview.token and is never printed. Exits 1 when any check fails.
// Desktop 1440 (Chromium), iPhone 13 and 320 px (WebKit), EN + BM: no horizontal overflow (also with every checker answer
// open and after scrolling), no broken image, no page error, the demo video poster then player after one press, every example answered as expected.
import { chromium, webkit, devices } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { closedTexts, scanWaiting } from "../tests/e2e/waiting-scan.ts";
import { youtubeId, embedUrl } from "../lib/video.ts";

const [base, out] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: node scripts/check-preview.mjs <base-url> <out-dir>");
mkdirSync(out, { recursive: true });
const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(file(path));
const config = json("kit.config.json");
const examples = json("data/try.json").examples;
const settle = json("data/world.json").motion.totalMs + 800; // the count and the stamp
const PLAYER_MS = 30_000;
const SHOT_MS = 120_000; // a full page with the player in it is slow on a busy machine
const token = file("deploy/preview.token").trim();
const texts = Object.fromEntries(config.locales.map((lang) => [lang, json(`messages/${lang}.json`)]));

const targets = [
  { name: "desktop", engine: chromium, context: { viewport: { width: 1440, height: 900 } } },
  { name: "iphone", engine: webkit, context: { ...devices["iPhone 13"] } },
  { name: "w320", engine: webkit, context: { ...devices["iPhone 13"], viewport: { width: 320, height: 640 } } },
];

const problems = [];
let checks = 0;
const check = (ok, what) => {
  checks += 1;
  if (!ok) problems.push(what);
};

// Until the reveal, a visitor without the cookie must not be able to read the closed site, scripts included.
if (Date.now() < Date.parse(config.site.publicAt)) {
  const closed = closedTexts({ messages: Object.values(texts), checker: json("data/try.json"), open: json("data/world.json"), video: config.video });
  const get = async (url, headers) => {
    const response = await fetch(url, { headers });
    return { status: response.status, body: await response.text() };
  };
  const { leaks, scripts } = await scanWaiting(base, get, closed);
  check(scripts > 0, "waiting page: no script found to scan");
  check(leaks.length === 0, `waiting page: ${leaks.join("; ")}`);
  console.log(`waiting page: ${closed.length} closed texts looked for in 3 pages, their page data and ${scripts} scripts; ${leaks.length} leaks`);
}
if (process.argv[4] === "waiting") targets.length = 0; // only the scan above

for (const target of targets) {
  const browser = await target.engine.launch();
  for (const lang of config.locales) {
    const context = await browser.newContext(target.context);
    await context.addCookies([{ name: "lang", value: lang, url: base }]);
    const page = await context.newPage();
    const at = (what) => `${target.name} ${lang} ${what}`;
    page.on("pageerror", (e) => problems.push(at(`page error: ${e.message}`)));
    const noOverflow = async (what) => {
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(wide <= 0, at(`${what}: ${wide} px wider than the screen`));
    };
    const shot = (name, fullPage = false) => page.screenshot({ timeout: SHOT_MS, path: join(out, `${name}-${target.name}-${lang}.png`), fullPage });

    // Failure text must not carry the token, so this first visit reports without the URL.
    await page.goto(`${base}/?${config.site.previewParam}=${token}`, { waitUntil: "load" }).catch(() => {
      throw new Error(at("the preview link did not load"));
    });
    check(!page.url().includes(token), at("the token stays in the address"));
    const heading = page.getByRole("heading", { level: 1 });
    check((await heading.innerText()).trim() === texts[lang].home.title, at("/: not the full home page"));
    await page.waitForTimeout(settle);
    await shot("home");
    // The poster with one play button first (PELAN N6): no player from another site until the reader asks for it.
    const facade = page.locator("section[aria-labelledby=video]").getByRole("button", { name: texts[lang].home.videoPlay });
    await facade.scrollIntoViewIfNeeded();
    check((await page.locator("iframe[data-video-player]").count()) === 0, at("/: the player loads before play is pressed"));
    await page.waitForTimeout(settle);
    await shot("poster");
    await facade.click();
    const player = page.locator("iframe[data-video-player]");
    const id = youtubeId(config.video);
    check((await player.getAttribute("src")) === embedUrl(id ?? "", true), at("/: the demo video does not play after the press"));
    // Another site's page; WebKit needs several seconds. Its title shows when it can play, its <video> once it plays.
    const ready = page.frameLocator("iframe[data-video-player]").locator("video").or(page.frameLocator("iframe[data-video-player]").getByText(config.name)).first();
    check(await ready.waitFor({ timeout: PLAYER_MS }).then(() => true, () => false), at("/: the player did not load"));
    await page.waitForTimeout(1500); // its picture
    await shot("video");
    for (const img of await page.locator("main img").all()) {
      await img.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      check(await img.evaluate((el) => el.decode().then(() => el.naturalWidth > 0, () => false)), at(`/: broken image ${await img.getAttribute("src")}`));
    }
    await noOverflow("/ after scrolling");
    await shot("home-full", true);

    await page.goto(`${base}/try`, { waitUntil: "load" });
    for (const example of examples) {
      await page.getByText(texts[lang].check.example[example.id], { exact: true }).click();
      await page.getByRole("button", { name: texts[lang].check.run }).click();
      const answer = page.locator(`[data-decision=${example.expected.decision}]`);
      const seen = await answer.waitFor({ timeout: 15_000 }).then(() => true, () => false);
      check(seen, at(`/try ${example.id}: not ${example.expected.decision}`));
      for (const code of example.expected.checks) check((await answer.locator(`[data-check=${code}]`).count()) > 0, at(`/try ${example.id}: ${code} missing`));
      await noOverflow(`/try ${example.id}`);
      if (example.id === "forest") {
        await page.waitForTimeout(2500); // the scroll to the answer and the pixel count end
        await shot("try-answer"); // what the reader sees, toast included
        await shot("try-forest", true);
      }
    }

    await page.goto(`${base}/judges`, { waitUntil: "load" });
    check((await heading.innerText()).trim() === texts[lang].judges.title, at("/judges: not the guide"));
    await noOverflow("/judges");
    await shot("judges");
    // every link of the guide that stays on this site answers (CONNECTOR.md was a 404 until D105)
    const own = (await page.locator("article a[href]").evaluateAll((as) => as.map((a) => a.href))).filter((h) => h.startsWith(base));
    for (const href of new Set(own)) {
      const status = (await page.request.get(href)).status();
      check(status === 200, at(`/judges link ${new URL(href).pathname}: HTTP ${status}`));
    }
    await page.goto(`${base}/judges/connector`, { waitUntil: "load" });
    await noOverflow("/judges/connector");
    await shot("judges-connector");
    await context.close();
  }
  await browser.close();
}
console.log(`${checks} checks, ${problems.length} problems`);
for (const p of problems) console.log(`- ${p}`);
process.exit(problems.length ? 1 : 0);
