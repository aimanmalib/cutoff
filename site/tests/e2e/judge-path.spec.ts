import { expect, test } from "@playwright/test";
import { config, demo, en, fill, money, ms, watch } from "./helpers";

// The path a judge takes in their first two minutes. If this file is green on both engines, the entry can be judged.
const amount = demo.request.defaultAmount;
const short = demo.scenarios.find((s: { id: string }) => s.id === "short");
const paidShort = Math.floor(amount * short.paidRatio);
// The hero rests on the ending named in data/demo.json (hero.scenario): the one that shows the conflict.
const heroScenario = demo.scenarios.find((s: { id: string }) => s.id === demo.hero.scenario);
const heroOutcome = !heroScenario.failsAt ? "arrived" : heroScenario.paidRatio > 0 ? "short" : "expired";

test("first screen: one sentence names the problem, one primary action, the product in a frame", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.hero.title);
  const primary = page.locator("main").getByRole("link", { name: en.hero.primary });
  await expect(primary).toBeVisible();
  const box = await primary.boundingBox();
  expect(box!.y + box!.height, "primary action sits on the first screen").toBeLessThanOrEqual(page.viewportSize()!.height);
  // the product is ON the first screen at both sizes (a drawn phone on a laptop, its key card on a phone)
  const product = page.getByRole("img", { name: fill(en.hero.frameLabel) });
  await expect(product).toBeVisible();
  expect((await product.boundingBox())!.y, "product starts on the first screen").toBeLessThan(page.viewportSize()!.height);
  await expect(page.getByText(fill(en.hero.how))).toBeVisible();
  // the event strip: honest label always; slides / video / source links only when kit.config.json sets them
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(fill(en.notice.text));
  for (const [key, label] of [["slides", en.notice.slides], ["video", en.notice.video], ["repo", en.notice.source]] as const) {
    await expect(notice.getByRole("link", { name: label })).toHaveCount(config[key] ? 1 : 0);
  }
  // the product in the frame is alive: the run plays once and the stamp lands
  await expect(page.locator(`main [data-outcome=${heroOutcome}] [data-stamp]:visible`).first()).toBeVisible();
  log.expectClean();
});

test("judge path: form, waiting, arrived", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: en.hero.primary }).click();
  await expect(page).toHaveURL(/\/try$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.try.title);

  // error first: an empty note is refused with a sentence that says what to do
  await page.getByRole("button", { name: en.try.submit }).click();
  await expect(page.locator("form [role=alert]")).toHaveText(en.try.errorNoteRequired);
  await expect(page.getByLabel(en.try.note)).toBeFocused();

  await page.getByLabel(en.try.note).fill(en.try.notePlaceholder);
  await page.getByRole("button", { name: en.try.submit }).click();
  await expect(page.locator("[data-phase=waiting]")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.seller.waiting, { amount: money(amount) }));
  await expect(page.getByRole("list", { name: en.steps.progress })).toBeVisible();

  await expect(page.locator("[data-phase=arrived]")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.seller.arrived, { amount: money(amount) }));
  await expect(page.locator("[data-phase=arrived] [data-stamp=accent]").first()).toBeVisible();
  await expect(page.locator("[data-sonner-toast]").first()).toContainText(fill(en.seller.arrived, { amount: money(amount) }));

  await page.getByRole("button", { name: en.try.again }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.try.title);
  log.expectClean();
});

test("judge path: the endings that fail say what happened and what to do", async ({ page }) => {
  const log = watch(page);
  await page.goto("/try");
  await page.getByLabel(fill(en.try.amount, { symbol: "RM" })).fill("0");
  await page.getByLabel(en.try.note).fill(en.try.notePlaceholder);
  await page.getByRole("button", { name: en.try.submit }).click();
  await expect(page.locator("form [role=alert]")).toHaveText(fill(en.try.errorAmountRange, { min: money(demo.request.min), max: money(demo.request.max) }));

  await page.getByLabel(fill(en.try.amount, { symbol: "RM" })).fill(String(amount));
  await page.getByText(en.try.scenarioShort).click();
  await page.getByRole("button", { name: en.try.submit }).click();
  await expect(page.locator("[data-phase=short]")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(en.seller.short, { paid: money(paidShort) }));
  await expect(page.getByText(fill(en.try.shortLead, { owed: money(amount - paidShort) }))).toBeVisible();
  await page.getByRole("button", { name: en.try.remind }).click();
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: en.try.reminded })).toBeVisible();

  await page.getByRole("button", { name: en.try.again }).click();
  await page.getByLabel(en.try.note).fill(en.try.notePlaceholder);
  await page.getByText(en.try.scenarioExpired).click();
  await page.getByRole("button", { name: en.try.submit }).click();
  await expect(page.locator("[data-phase=expired]")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.seller.expired);
  log.expectClean();
});

test("demo stage: every actor on one screen, timed stepper, a total that climbs", async ({ page }) => {
  const log = watch(page);
  await page.goto("/stage");
  const total = page.getByTestId("ledger-total");
  await expect(total).toHaveText(money(demo.ledger.arrivedBefore));
  await expect(page.getByTestId("caption")).toHaveText(en.stage.captionIdle);

  // walk one step by hand, the way a presenter does
  await page.getByRole("button", { name: en.stage.next }).click();
  await expect(page.locator("[data-step=requested][data-state=active]")).toBeVisible();
  await expect(page.getByTestId("caption")).toHaveText(en.stage.captionRequested);

  // then let it run
  await page.getByRole("button", { name: en.stage.play }).click();
  await expect(page.locator("[data-phase=arrived]")).toBeVisible();
  await expect(page.locator("[data-step=arrived][data-state=done]")).toBeVisible();
  await expect(total).toHaveText(money(demo.ledger.arrivedBefore + amount));
  await expect(page.getByTestId("caption")).toHaveText(en.stage.captionDone);
  await expect(page.locator("[data-stamp=accent]")).toHaveCount(2); // seller and customer get the same stamp

  // an ending that fails: the stepper stops where it failed and the total only moves by what arrived
  await page.getByText(en.try.scenarioShort).click();
  await page.getByRole("button", { name: en.stage.play }).click();
  await expect(page.locator("[data-phase=short]")).toBeVisible();
  await expect(page.locator(`[data-step=${short.failsAt}][data-state=failed]`)).toBeVisible();
  await expect(total).toHaveText(money(demo.ledger.arrivedBefore + paidShort));
  log.expectClean();
});

test("language: the toggle switches every screen and the choice survives a reload", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.hero.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await page.goto("/try");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.try.title);
  await page.getByRole("button", { name: "EN" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.try.title);
  log.expectClean();
});

test("reduced motion: the hero shows the end state without playing", async ({ page }) => {
  // No stopwatch here: on a busy machine hydration alone can take seconds. The app says whether it skipped the run
  // (data-autoplay="off"), and the end state must be showing inside that same element.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(`main [data-autoplay=off] [data-outcome=${heroOutcome}]:visible`).first()).toBeVisible();
});

test("full motion: the hero plays the run (autoplay is on)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main [data-autoplay=on]:visible").first()).toBeVisible();
  await expect(page.locator("main [data-autoplay=off]")).toHaveCount(0);
});
