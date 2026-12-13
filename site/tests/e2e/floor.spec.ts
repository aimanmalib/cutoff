import { expect, test } from "@playwright/test";
import { en, expectFloor, watch } from "./helpers";

// Visual floor, measured not eyeballed: no horizontal overflow (also at 320 px, also in the long language),
// every tappable thing at least 44 px, a clean console, on every page and in every state a judge can reach.
const PAGES = ["/", "/try", "/judges"];
const NARROW = { width: 320, height: 640 };

for (const path of PAGES) {
  test(`floor ${path}`, async ({ page }) => {
    const log = watch(page);
    // The checker fetches the engine on arrival; let it land so a reload does not cancel it mid-flight.
    await page.goto(path, { waitUntil: "networkidle" });
    await expectFloor(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectFloor(page);

    await page.setViewportSize(NARROW);
    // The checker fetches the engine on arrival; let it land so a reload does not cancel it mid-flight.
    await page.goto(path, { waitUntil: "networkidle" });
    await expectFloor(page);

    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expectFloor(page);
    log.expectClean();
  });
}

test("floor: end states of the checker at 320 px (answer, opened source, error)", async ({ page }) => {
  const log = watch(page);
  await page.setViewportSize(NARROW);
  await page.goto("/try");
  await page.getByLabel(en.check.file).fill("");
  await page.getByRole("button", { name: en.check.run }).click();
  await expect(page.locator("form [role=alert]")).toBeVisible();
  await expectFloor(page);
  for (const id of ["forest", "swapped"]) {
    await page.getByText(en.check.example[id], { exact: true }).click();
    await page.getByRole("button", { name: en.check.run }).click();
    await expect(page.locator("[data-decision] [data-stamp]")).toBeVisible();
    await expectFloor(page);
  }
  await page.locator("[data-reason] summary").first().click();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expectFloor(page);
  log.expectClean();
});
