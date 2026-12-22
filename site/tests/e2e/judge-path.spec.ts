import { expect, test } from "@playwright/test";
import { config, en, fill, ms, tryData, watch } from "./helpers";
import { embedUrl, youtubeId } from "../../lib/video";
import answerShots from "../../data/answer-shots.json";

// The path a judge takes in their first minutes: the first screen, the checker with every example, the guide.
// Expected answers come from data/try.json, which scripts/jana-laman.mjs computes by running the same engine bundle.
const appEn = tryData.texts.en;
const examples = tryData.examples as { id: string; label: string; expected: { decision: string; checks: string[]; forestPercent: number | null } }[];

test("first screen: one sentence names the problem, one primary action; further down the forest map counts a plot", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.home.title);
  const primary = page.locator("main").getByRole("link", { name: en.home.primary });
  await expect(primary).toBeVisible();
  const box = await primary.boundingBox();
  expect(box!.y + box!.height, "primary action sits on the first screen").toBeLessThanOrEqual(page.viewportSize()!.height);
  // The forest map waits for the reader: nothing is counted before its section is on screen.
  await expect(page.getByTestId("world")).toHaveAttribute("data-done", "false");
  await page.getByTestId("world").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("world")).toHaveAttribute("data-done", "true");
  await expect(page.locator("[data-testid=world] [data-stamp]")).toBeVisible();
  // thirteen checks, titles from the app's own locales
  await expect(page.locator("section[aria-labelledby=checks] li")).toHaveCount(Object.keys(appEn.checks).length);
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(fill(en.notice.text));
  for (const [key, label] of [["slides", en.notice.slides], ["video", en.notice.video], ["repo", en.notice.source]] as const) {
    await expect(notice.getByRole("link", { name: label })).toHaveCount(config[key] ? 1 : 0);
  }
  await expect(page.getByRole("link", { name: en.home.install })).toHaveCount(config.install ? 1 : 0);
  // three answers, each with its real Jira panel (data/answer-shots.json), loaded and described in words
  for (const shot of answerShots.shots) {
    const img = page.locator(`[data-answer=${shot.answer}] figure img`);
    await expect(img).toHaveAttribute("src", shot.src);
    await expect(img).toHaveAttribute("alt", en.home.answerShot[shot.answer as keyof typeof en.home.answerShot]);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(shot.width);
  }
  // the demo video: the poster and one play button first (no player from another site until asked), then it plays in
  // the page (full screen allowed); before it is published, the poster and a note stand in
  const video = page.locator("section[aria-labelledby=video]");
  if (config.video && youtubeId(config.video)) {
    const facade = video.getByRole("button", { name: en.home.videoPlay });
    await facade.scrollIntoViewIfNeeded();
    await expect.poll(() => facade.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(video.locator("iframe")).toHaveCount(0);
    await facade.click();
    const player = video.locator("iframe[data-video-player]");
    await expect(player).toHaveAttribute("src", embedUrl(youtubeId(config.video)!, true));
    await expect(player).toHaveAttribute("allowfullscreen", "");
    await expect(player).toHaveAttribute("allow", /fullscreen/);
  } else {
    const poster = video.locator("[data-video-poster] img");
    await poster.scrollIntoViewIfNeeded();
    await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(video).toContainText(config.video ? en.home.video : en.home.videoPending);
  }
  log.expectClean();
});

test("judge path: home → checker → every example gives the answer the engine gives", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: en.home.primary }).click();
  await expect(page).toHaveURL(/\/try$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.check.title);
  await expect(page.getByText(en.check.empty)).toBeVisible();

  for (const ex of examples) {
    await page.getByText(en.check.example[ex.id], { exact: true }).click();
    await expect(page.getByLabel(en.check.file)).toHaveValue(/FeatureCollection/);
    await page.getByRole("button", { name: en.check.run }).click();
    const answer = page.locator(`[data-decision=${ex.expected.decision}]`);
    await expect(answer, ex.id).toBeVisible();
    await expect(answer.locator("[data-stamp]")).toHaveText(appEn.decision[ex.expected.decision]);
    for (const check of ex.expected.checks) await expect(answer.locator(`[data-check=${check}]`).first(), `${ex.id} ${check}`).toBeVisible();
    if (ex.expected.forestPercent !== null) {
      await expect(answer.locator("[data-forest]")).toHaveAttribute("data-forest", String(Math.round(ex.expected.forestPercent)));
      await expect(answer.getByRole("img", { name: fill(en.check.mapLabel, { label: ex.label }) })).toBeVisible();
    }
  }
  await expect(page.locator("[data-sonner-toast]").first()).toContainText(en.check.toast);
  log.expectClean();
});

test("checker: an empty file is refused with a sentence that says what to do; a source opens with its quote", async ({ page }) => {
  const log = watch(page);
  await page.goto("/try");
  await page.getByLabel(en.check.file).fill("");
  await page.getByRole("button", { name: en.check.run }).click();
  await expect(page.locator("form [role=alert]")).toHaveText(en.check.errorEmpty);
  await expect(page.getByLabel(en.check.file)).toBeFocused();

  await page.getByText(en.check.example.point, { exact: true }).click();
  await page.getByRole("button", { name: en.check.run }).click();
  const reason = page.locator("[data-check=G5]").first();
  await reason.locator("summary").click();
  await expect(reason.locator("blockquote").first()).toBeVisible();
  log.expectClean();
});

test("checker in Malay: app texts in Malay, answer stamped", async ({ page }) => {
  const log = watch(page);
  await page.goto("/try");
  // A check in English first: its toast must not stay on screen in English after the switch.
  await page.getByRole("button", { name: en.check.run }).click();
  await expect(page.locator("[data-sonner-toast]")).toHaveText(en.check.toast);
  await page.getByRole("button", { name: "BM" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.check.title);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await page.getByText(ms.check.example.swapped, { exact: true }).click();
  await page.getByRole("button", { name: ms.check.run }).click();
  await expect(page.locator("[data-decision=blocked] [data-stamp]")).toHaveText(tryData.texts.ms.decision.blocked);
  await expect(page.locator("[data-sonner-toast]")).toHaveText(ms.check.toast);
  log.expectClean();
});

test("judges' guide: the numbers table and the install line", async ({ page }) => {
  const log = watch(page);
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: en.home.secondary }).click();
  await expect(page).toHaveURL(/\/judges$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.judges.title);
  await expect(page.getByRole("heading", { name: "Numbers you should see" })).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
  await expect(page.getByText(config.install ? en.judges.install : en.judges.installPending).first()).toBeVisible();
  log.expectClean();
});

test("judges' guide: every link on this site answers 200; the connector details open as a page", async ({ page }) => {
  const log = watch(page);
  await page.goto("/judges");
  const origin = new URL(page.url()).origin;
  const hrefs = await page.locator("article a[href]").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  const own = [...new Set(hrefs.filter((h) => h.startsWith(origin)))];
  expect(own.length, "the guide links to pages of this site").toBeGreaterThan(0);
  for (const href of own) expect((await page.request.get(href)).status(), href).toBe(200);
  await page.getByRole("link", { name: "data scope, permissions, sync and deletion" }).click();
  await expect(page).toHaveURL(/\/judges\/connector$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cutoff Teamwork Graph connector");
  await expect(page.getByRole("heading", { name: "Data scope" })).toBeVisible();
  await page.getByRole("link", { name: en.judges.back }).click();
  await expect(page).toHaveURL(/\/judges$/);
  log.expectClean();
});
