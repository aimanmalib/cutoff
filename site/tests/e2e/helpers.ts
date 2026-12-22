import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, type Request } from "@playwright/test";

const read = (file: string) => JSON.parse(readFileSync(join(__dirname, "..", "..", file), "utf8"));
export const en = read("messages/en.json");
export const ms = read("messages/ms.json");
export const config = read("kit.config.json");
export const tryData = read("data/try.json");
export const world = read("data/world.json");

/** Fill `{name}`-style placeholders the way lib/i18n.ts does. */
export const fill = (text: string, vars: Record<string, string | number> = {}) => {
  const all: Record<string, string | number> = { name: config.name, event: config.event, ...vars };
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => String(all[key] ?? whole));
};


/** Collects console errors, page errors and failed requests; call `expectClean()` at the end of a test. */
export function watch(page: Page) {
  const problems: string[] = [];
  // Requests of this site still on the wire: a test that navigates while they run cancels them itself (WebKit reports
  // the lazy image a scroll just started as «Load request cancelled»), so it calls `settle()` before leaving the page.
  const inFlight = new Set<Request>();
  // A route prefetch (?_rsc=) cut short by navigation: Chromium reports a failed request, WebKit a page error.
  // The kit's own links do not prefetch; this keeps the watcher honest if an entry adds one that does.
  const prefetchCut = (text: string) => text.includes("_rsc=") && /cancel|abort|access control checks/i.test(text);
  // The embedded video player is another site's page: what it loads, and cancels when the reader leaves, is not this site's
  // error. Only its own frame is left out; scripts/check-preview.mjs checks on the live host that the player loads.
  const inPlayer = (url: string) => /^https:\/\/www\.youtube-nocookie\.com\//.test(url);
  const fromPlayer = (r: Request) => {
    if (inPlayer(r.url())) return true;
    try {
      return inPlayer(r.frame().url());
    } catch {
      return false; // no frame yet: a navigation of the page itself
    }
  };
  page.on("console", (m) => m.type() === "error" && !prefetchCut(m.text()) && !inPlayer(m.location().url) && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => !prefetchCut(e.message) && problems.push(`pageerror: ${e.message}`));
  page.on("request", (r) => !fromPlayer(r) && inFlight.add(r));
  page.on("requestfinished", (r) => inFlight.delete(r));
  page.on("requestfailed", (r) => {
    inFlight.delete(r);
    const why = r.failure()?.errorText ?? "";
    if (prefetchCut(`${r.url()} ${why}`) || fromPlayer(r)) return;
    problems.push(`requestfailed: ${r.url()} ${why}`);
  });
  page.on("response", (r) => r.status() >= 400 && !fromPlayer(r.request()) && problems.push(`http ${r.status()}: ${r.url()}`));
  return {
    expectClean: () => expect(problems).toEqual([]),
    settle: () => expect.poll(() => inFlight.size, { message: "requests still loading" }).toBe(0),
  };
}

export const TOUCH_MIN = 44; // CSS px, WCAG 2.5.5

/** Visual floor for one rendered page: nothing wider than the viewport, nothing tappable smaller than 44 px. */
export async function expectFloor(page: Page) {
  const result = await page.evaluate((min) => {
    const root = document.documentElement;
    const small: string[] = [];
    document.querySelectorAll("a, button, input:not([type=hidden]), select, textarea, summary, label:has(input)").forEach((el) => {
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!box.width || !box.height || style.visibility === "hidden") return;
      if (el.closest(".sr-only") || el.closest("[aria-hidden=true]") || el.closest("[data-sonner-toaster]")) return;
      if (el.matches("input[type=radio], input[type=checkbox]")) return; // measured through their label
      if (el.matches("a") && style.display.startsWith("inline") && el.closest("p, li, dd")) return; // links inside a sentence
      if (box.height < min - 0.5 || box.width < min - 0.5) {
        small.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    });
    // Name what sticks out, so a failure says which element to fix instead of only how many pixels.
    const wide = [...document.querySelectorAll("body *")]
      .map((el) => ({ el, right: el.getBoundingClientRect().right }))
      .filter((x) => x.right > root.clientWidth + 0.5)
      // Content clipped by its own scroll box (a wide table in overflow-x:auto) does not widen the page: skip it.
      .filter((x) => {
        for (let p = x.el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowX !== "visible") return false;
        }
        return true;
      })
      .sort((a, b) => b.right - a.right)
      .slice(0, 6)
      .map((x) => `${x.el.tagName.toLowerCase()}.${String(x.el.className).split(" ").slice(0, 4).join(".")} right=${Math.round(x.right)} "${(x.el.textContent ?? "").trim().slice(0, 24)}"`);
    const overflow = root.scrollWidth - root.clientWidth;
    return { overflow, wide: overflow > 0 ? wide : [], small };
  }, TOUCH_MIN);
  expect(result.wide, `horizontal overflow of ${result.overflow}px`).toEqual([]);
  expect(result.overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
  expect(result.small, "touch targets under 44 px").toEqual([]);
}

/**
 * What the reader sees of a drawing: neutral pixels of the ink's side in its screenshot, dark on a light page and light on a dark
 * one (a thin line on a 1x screen is grey, forest is green). `share` = part of the picture that is ink,
 * `spread` = longer side of the ink's bounding box over the picture's width. An <svg> can be «visible» and still blank.
 * The screenshot is decoded on an empty page, so the site's own content policy stays out of it.
 */
export async function inkOf(drawing: Locator, page: "light" | "dark" = "light") {
  const png = (await drawing.screenshot()).toString("base64");
  const blank = await drawing.page().context().newPage();
  try {
    return await blank.evaluate(async ([src, onDark]) => {
      const image = new Image();
      image.src = src as string;
      await image.decode();
      const { width, height } = image;
      const context = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, width, height);
      let count = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
      for (let i = 0; i < data.length; i += 4) {
        const light = Math.max(data[i]!, data[i + 1]!, data[i + 2]!), dark = Math.min(data[i]!, data[i + 1]!, data[i + 2]!);
        if ((onDark ? dark < 85 : light > 170) || light - dark > 30) continue;
        const x = (i / 4) % width, y = Math.floor(i / 4 / width);
        count++;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      return { share: count / (width * height), spread: count ? Math.max(x1 - x0, y1 - y0) / width : 0 };
    }, [`data:image/png;base64,${png}`, page === "dark"] as const);
  } finally {
    await blank.close();
  }
}
