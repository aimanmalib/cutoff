import { expect, test, type Page } from "@playwright/test";
import { en, expectFloor, fill, inkOf, ms, tryData, watch } from "./helpers";

// The first screen is the checker itself: the answer of the first example is stamped on arrival, inside the first
// viewport on a phone, and every example answers in place. Expected answers come from data/try.json (same engine).
const examples = tryData.examples as { id: string; label: string; text: string; expected: { decision: string; forestPercent: number | null } }[];
const hero = (page: Page) => page.getByTestId("hero-check");

test("hero: the answer is stamped inside the first screen, without scrolling", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  const stamp = hero(page).locator("[data-stamp]");
  await expect(stamp).toHaveText(tryData.texts.en.decision[examples[0]!.expected.decision]);
  await expect(hero(page)).toHaveAttribute("data-live", "true");
  await page.waitForTimeout(800); // the stamp lands from a larger size
  const height = page.viewportSize()!.height;
  for (const [what, el] of [["stamp", stamp], ["primary action", page.locator("main").getByRole("link", { name: en.home.primary })]] as const) {
    const box = (await el.boundingBox())!;
    expect(box.y, what).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, what).toBeLessThanOrEqual(height);
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  log.expectClean();
});

test("hero: every example is answered in place, with its plot drawn", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-live", "true");
  for (const ex of examples) {
    await hero(page).getByText(en.check.example[ex.id], { exact: true }).click();
    await expect(hero(page).locator("[data-decision]"), ex.id).toHaveAttribute("data-decision", ex.expected.decision);
    await expect(hero(page).locator("[data-stamp]")).toHaveText(tryData.texts.en.decision[ex.expected.decision]);
    await expect(hero(page).getByText(ex.label, { exact: true })).toBeVisible();
    await expect(hero(page).getByRole("img")).toBeVisible();
    if (ex.expected.forestPercent) await expect(hero(page)).toContainText(fill(en.check.forest, { share: Math.round(ex.expected.forestPercent) }));
  }
  await expect(page).toHaveURL(/\/$/);
  log.expectClean();
});

// Regression: WebKit left «Swapped lat/lon» and «Crossing outline» as empty grey boxes while the <svg> counted as visible.
test("hero: every plot is really drawn, measured in ink", async ({ page }) => {
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-live", "true");
  for (const ex of examples) {
    await hero(page).getByText(en.check.example[ex.id], { exact: true }).click();
    await expect(hero(page).getByText(ex.label, { exact: true })).toBeVisible();
    const ink = await inkOf(hero(page).getByRole("img"));
    expect.soft(ink.share, `${ex.id}: share of the picture that is ink`).toBeGreaterThan(0.002);
    const isPoint = JSON.parse(ex.text).features[0].geometry.type === "Point";
    if (!isPoint) expect.soft(ink.spread, `${ex.id}: the outline fills its picture`).toBeGreaterThan(0.4);
  }
});

test("hero: when the engine does not load it says so", async ({ page }) => {
  await page.route("**/engine/**", (route) => route.abort());
  await page.goto("/");
  await expect(hero(page).getByRole("alert")).toHaveText(en.check.errorLoad);
});

test("hero: the notice strip is one line on a phone, in both languages, and 320 px holds", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the short strip is the phone's");
  await page.goto("/");
  const lines = () =>
    page.getByTestId("notice").evaluate((el) => {
      const s = getComputedStyle(el);
      return (el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / parseFloat(s.lineHeight);
    });
  const oneLine = async (at: string) => expect(await lines(), at).toBeLessThan(1.5);
  await oneLine("en, iPhone 13");
  await page.setViewportSize({ width: 320, height: 640 });
  await oneLine("en, 320");
  await expect(hero(page)).toHaveAttribute("data-live", "true");
  for (const ex of examples) {
    await hero(page).getByText(en.check.example[ex.id], { exact: true }).click();
    await expectFloor(page);
  }
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByTestId("notice")).toContainText(fill(ms.notice.short));
  await oneLine("ms, 320");
  await expectFloor(page);
});
