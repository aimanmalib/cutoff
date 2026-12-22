import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { en, expectFloor, inkOf, tryData, watch, world } from "./helpers";

// A reader whose device is dark gets the dark palette of design/tokens.json on every page: measured, not assumed.
const palette = JSON.parse(readFileSync(join(__dirname, "..", "..", "design", "tokens.json"), "utf8")).color;
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
const examples = tryData.examples as { id: string; label: string; text: string }[];

test.use({ colorScheme: "dark" });

/** Text under WCAG AA on its own background: 4.5:1, or 3:1 when it is large (24 px, or 18.66 px bold). */
const faint = (page: Page) =>
  page.evaluate(() => {
    const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
    // Colours arrive as rgb(), oklab() or color(): the canvas turns each into the pixel the reader gets.
    const paint = (...layers: string[]) => {
      context.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        context.fillStyle = layer;
        context.fillRect(0, 0, 1, 1);
      }
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const found: string[] = [];
    let seen = 0;
    document.querySelectorAll("body *").forEach((el) => {
      const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent!.trim()).join(" ").trim();
      if (!own || !el.checkVisibility({ visibilityProperty: true }) || el.closest(".sr-only, script, style")) return;
      const behind: string[] = [];
      for (let p: Element | null = el; p; p = p.parentElement) {
        const colour = getComputedStyle(p).backgroundColor;
        const alpha = paint(colour)[3]!;
        if (alpha) behind.unshift(colour);
        if (alpha === 255) break;
      }
      const style = getComputedStyle(el);
      const [hi, lo] = [lum(paint(...behind, style.color)), lum(paint(...behind))].sort((a, b) => b - a);
      const ratio = (hi! + 0.05) / (lo! + 0.05);
      const size = parseFloat(style.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      seen++;
      if (ratio < (large ? 3 : 4.5)) found.push(`${ratio.toFixed(2)}:1 "${own.slice(0, 40)}"`);
    });
    return { found, seen };
  });

async function expectDark(page: Page, at: string) {
  const body = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]);
  expect(body, at).toEqual([rgb(palette.dark.background), rgb(palette.dark.text)]);
  const { found, seen } = await faint(page);
  expect(seen, `${at}: texts measured`).toBeGreaterThan(10);
  expect(found, `${at}: text that is hard to read`).toEqual([]);
  await expectFloor(page);
}

for (const path of ["/", "/try", "/judges", "/judges/independent-check"]) {
  test(`dark ${path}: dark page, readable text, nothing sticks out, down to 320 px`, async ({ page }) => {
    const log = watch(page);
    await page.goto(path, { waitUntil: "networkidle" });
    await expectDark(page, path);
    await page.setViewportSize({ width: 320, height: 640 });
    await expectDark(page, `${path} at 320 px`);
    await log.settle();
    log.expectClean();
  });
}

test("dark: every plot of the first screen is drawn in light ink, and the forest map is the dark one", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByTestId("hero-check");
  await expect(hero).toHaveAttribute("data-live", "true");
  for (const ex of examples) {
    await hero.getByText(en.check.example[ex.id], { exact: true }).click();
    await expect(hero.getByText(ex.label, { exact: true })).toBeVisible();
    const ink = await inkOf(hero.getByRole("img"), "dark");
    expect.soft(ink.share, `${ex.id}: share of the picture that is ink`).toBeGreaterThan(0.002);
    expect.soft(ink.share, `${ex.id}: the picture is not a light sheet`).toBeLessThan(0.5);
  }
  const map = page.getByTestId("world");
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveAttribute("data-done", "true");
  await expect.poll(() => map.locator("img").evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(world.assetDark);
});

test("dark: the checker's answers, opened source and toast stay readable", async ({ page }) => {
  await page.goto("/try", { waitUntil: "networkidle" });
  for (const id of ["forest", "swapped"]) {
    await page.getByText(en.check.example[id], { exact: true }).click();
    await page.getByRole("button", { name: en.check.run }).click();
    await expect(page.locator("[data-decision] [data-stamp]")).toBeVisible();
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
    await page.waitForTimeout(800); // the stamp and the toast fade in
    await expectDark(page, id);
  }
  await page.locator("[data-reason] summary").first().click();
  await expectDark(page, "opened source");
});

test("a light device keeps the light page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", rgb(palette.light.background));
  await expect(page.locator("body")).toHaveCSS("color", rgb(palette.light.text));
});
