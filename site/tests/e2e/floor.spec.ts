import { expect, test } from "@playwright/test";
import { en, expectFloor, watch } from "./helpers";

// Visual floor, measured not eyeballed: no horizontal overflow (also at 320 px, also in the long language),
// every tappable thing at least 44 px, a clean console, on every page and in every state a judge can reach.
const PAGES = ["/", "/try", "/stage", "/dev"];
const NARROW = { width: 320, height: 640 };

for (const path of PAGES) {
  test(`floor ${path}`, async ({ page }) => {
    const log = watch(page);
    await page.goto(path);
    await expectFloor(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectFloor(page);

    await page.setViewportSize(NARROW);
    await page.goto(path);
    await expectFloor(page);

    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expectFloor(page);
    log.expectClean();
  });
}

test("floor: end states of the judge path and the stage at 320 px", async ({ page }) => {
  const log = watch(page);
  await page.setViewportSize(NARROW);
  await page.goto("/try");
  await page.getByRole("button", { name: en.try.submit }).click(); // error state
  await expectFloor(page);
  await page.getByLabel(en.try.note).fill(en.try.notePlaceholder);
  await page.getByText(en.try.scenarioShort).click();
  await page.getByRole("button", { name: en.try.submit }).click();
  await expectFloor(page); // waiting
  await expect(page.locator("[data-phase=short]")).toBeVisible();
  await expectFloor(page);

  await page.goto("/stage");
  await page.getByRole("button", { name: en.stage.play }).click();
  await expect(page.locator("[data-phase=arrived]")).toBeVisible();
  await expectFloor(page);
  log.expectClean();
});
