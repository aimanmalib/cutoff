import { expect, test } from "@playwright/test";
import { en, expectFloor, watch } from "./helpers";

// Visual floor, measured not eyeballed: no horizontal overflow (also at 320 px, also in the long language),
// every tappable thing at least 44 px, a clean console, on every page and in every state a judge can reach.
const PAGES = ["/", "/try", "/judges", "/judges/connector"];
const NARROW = { width: 320, height: 640 };

for (const path of PAGES) {
  test(`floor ${path}`, async ({ page }) => {
    const log = watch(page);
    // The checker fetches the engine on arrival; let it land so a reload does not cancel it mid-flight.
    await page.goto(path, { waitUntil: "networkidle" });
    await expectFloor(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectFloor(page);
    // The scroll starts the lazy images; leaving before they land would cancel them and count against the site.
    await log.settle();

    await page.setViewportSize(NARROW);
    // The narrower layout reflows the scrolled page and can bring another lazy image into view (WebKit: page-dark.png);
    // the next visit would cancel it mid-flight, so it lands first.
    await log.settle();
    // The checker fetches the engine on arrival; let it land so a reload does not cancel it mid-flight.
    await page.goto(path, { waitUntil: "networkidle" });
    await expectFloor(page);

    await page.getByRole("button", { name: "BM" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    await expectFloor(page);
    await log.settle();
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

test("floor: the stamp landing never widens the page at 320 px (measured on every frame)", async ({ page }) => {
  await page.setViewportSize(NARROW);
  await page.addInitScript(() => {
    const w = window as unknown as { widest: number };
    w.widest = 0;
    const look = () => {
      const root = document.documentElement;
      if (root) w.widest = Math.max(w.widest, root.scrollWidth - root.clientWidth);
      requestAnimationFrame(look);
    };
    look();
  });
  const widest = () => page.evaluate(() => (window as unknown as { widest: number }).widest);
  await page.goto("/");
  await expect(page.locator("[data-testid=hero-check] [data-stamp]")).toBeVisible();
  await page.getByTestId("world").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-testid=world] [data-stamp]")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await widest(), "home").toBe(0);
  await page.goto("/try");
  for (const id of Object.keys(en.check.example)) {
    await page.getByText(en.check.example[id], { exact: true }).click();
    await page.getByRole("button", { name: en.check.run }).click();
    await expect(page.locator("[data-decision] [data-stamp]")).toBeVisible();
    await page.waitForTimeout(700);
  }
  expect(await widest(), "checker").toBe(0);
});

test("floor: the toast never covers the answer stamp", async ({ page }) => {
  await page.goto("/try");
  await page.getByText(en.check.example.forest, { exact: true }).click();
  await page.getByRole("button", { name: en.check.run }).click();
  const toast = page.locator("[data-sonner-toast]").first();
  await expect(toast).toBeVisible();
  await page.waitForTimeout(1200); // the scroll to the answer and both entrances
  const [a, b] = [await toast.boundingBox(), await page.locator("[data-decision] [data-stamp]").boundingBox()];
  const apart = a!.y >= b!.y + b!.height || b!.y >= a!.y + a!.height || a!.x >= b!.x + b!.width || b!.x >= a!.x + a!.width;
  expect(apart, `toast ${JSON.stringify(a)} over stamp ${JSON.stringify(b)}`).toBe(true);
});
