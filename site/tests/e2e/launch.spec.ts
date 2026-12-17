import { expect, test } from "@playwright/test";
import { config, en, expectFloor, fill, ms, tryData, watch, world } from "./helpers";
import { E2E_PREVIEW_TOKEN, waitingUrl } from "./launch-env";
import { closedTexts, scanWaiting } from "./waiting-scan";

// Late reveal, both modes, through the real build (playwright.config.ts serves it twice with an injected clock).
// Waiting mode: every path is the waiting page, noindex, and it passes the visual floor on its own (RT-P4).
// Public mode (the default baseURL): the full site, no noindex.
const NARROW = { width: 320, height: 640 };
const W = waitingUrl();

test.describe("waiting mode (before site.publicAt)", () => {
  for (const path of ["/", "/try", "/judges"]) {
    test(`${path} is the waiting page, noindex`, async ({ page }) => {
      const log = watch(page);
      const response = await page.goto(W + path);
      expect(response!.status()).toBe(200);
      expect(response!.headers()["x-robots-tag"]).toBe("noindex");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.launch.title));
      log.expectClean();
    });
  }

  test("raw HTML carries the share card, description and noindex; robots.txt lets preview bots in", async ({ request }) => {
    const html = await (await request.get(W + "/")).text();
    const meta = (attr: string, name: string) =>
      html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`))?.[1] ??
      html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`))?.[1];
    expect(meta("name", "robots")).toMatch(/noindex/);
    expect(meta("name", "description")).toBe(fill(en.launch.meta.description));
    expect(meta("property", "og:title")).toBe(fill(en.launch.meta.title));
    expect(meta("name", "twitter:card")).toBe("summary_large_image");
    const og = meta("property", "og:image")!;
    expect(og.startsWith(`${config.url}/og.png`), og).toBe(true);
    const image = await request.get(W + new URL(og).pathname);
    expect(image.status()).toBe(200);
    expect((await image.body()).length).toBeLessThanOrEqual(300 * 1024);
    const robots = await (await request.get(W + "/robots.txt")).text();
    expect(robots).not.toMatch(/Disallow:\s*\/\s*$/m);
  });

  test("the response holds nothing of the site that is still closed, in HTML, page data or any script they name", async ({ request }) => {
    const closed = closedTexts({ messages: [en, ms], checker: tryData, open: world, video: config.video });
    expect(closed.length).toBeGreaterThan(50);
    const { leaks, scripts } = await scanWaiting(W, async (url, headers) => {
      const response = await request.get(url, { headers });
      return { status: response.status(), body: await response.text() };
    }, [...closed, "Numbers you should see", "data-video-player"]);
    expect(scripts).toBeGreaterThan(3);
    expect(leaks).toEqual([]);
  });

  test("visual floor: brand mark, a real image, four sections, no overflow at 320 px, both languages", async ({ page }) => {
    const log = watch(page);
    await page.goto(W + "/");
    await expect(page.locator("header img")).toHaveCount(1);
    await expect(page.locator("main h2")).toHaveCount(4);
    for (const key of ["when", "forge", "who", "source"]) await expect(page.locator("main h2").filter({ hasText: en.launch[key].title })).toHaveCount(1);
    const world = page.getByTestId("world");
    await expect(world.locator("img")).toHaveJSProperty("complete", true);
    expect(await world.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(world).toHaveAttribute("data-done", "true"); // the count ends and the outcome lands
    await expect(world.getByText(en.launch.figure.stamp)).toBeVisible();
    await expectFloor(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectFloor(page);
    await log.settle(); // what the scroll started lands before the next visit, as in floor.spec.ts

    await page.setViewportSize(NARROW);
    await page.goto(W + "/");
    await expectFloor(page);
    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(ms.launch.title));
    await expectFloor(page);
    log.expectClean();
  });

  test("the preview token opens the full site, drops itself from the address, and stays noindex", async ({ page, context }) => {
    await page.goto(`${W}/try?preview=${E2E_PREVIEW_TOKEN}`);
    await expect(page).toHaveURL(`${W}/try`);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(fill(en.launch.title));
    const cookie = (await context.cookies()).find((c) => c.name === config.site.previewCookie);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.value).not.toContain(E2E_PREVIEW_TOKEN);
    const home = await page.goto(W + "/");
    expect(home!.headers()["x-robots-tag"]).toBe("noindex");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.home.title));
    // the slides open with the preview cookie, like every other page
    const deck = await page.request.get(W + "/deck");
    expect(deck.status()).toBe(200);
    expect(deck.headers()["content-type"]).toBe("application/pdf");
  });

  test("a wrong token is the waiting page, with no hint", async ({ page, context }) => {
    await page.goto(`${W}/try?preview=${E2E_PREVIEW_TOKEN}x`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.launch.title));
    expect((await context.cookies()).find((c) => c.name === config.site.previewCookie)).toBeUndefined();
  });

  test("the slides are not served before the switch", async ({ request }) => {
    expect((await request.get(W + "/deck")).status()).toBe(404);
  });
});

test.describe("public mode (after site.publicAt)", () => {
  test("pages are the full site and indexable", async ({ page }) => {
    for (const path of ["/", "/try", "/judges"]) {
      const response = await page.goto(path);
      expect(response!.headers()["x-robots-tag"]).toBeUndefined();
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(fill(en.launch.title));
    }
    const deck = await page.request.get("/deck");
    expect(deck.status()).toBe(200);
    expect((await deck.body()).subarray(0, 5).toString()).toBe("%PDF-");
  });
});
