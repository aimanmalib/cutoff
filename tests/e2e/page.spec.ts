/// <reference lib="dom" />
// The Cutoff page end to end (PELAN C6): paste → engine in the browser → one resolver invoke per plot → map + headline.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };

const bukti = process.env.C6_BUKTI_DIR;

async function shot(page: Page, name: string, project: string): Promise<void> {
  if (bukti) await page.screenshot({ path: path.join(bukti, `${name}-${project}.png`), fullPage: true });
}

async function noSideScroll(page: Page): Promise<void> {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(o.sw, `scrollWidth ${o.sw} > clientWidth ${o.cw}`).toBeLessThanOrEqual(o.cw);
}

async function runExample(page: Page, s: typeof en, query = ''): Promise<void> {
  await page.goto(`/${query}`);
  await page.getByRole('button', { name: s.page.file.example }).click();
  await page.getByLabel(s.page.set.commodity).selectOption('cocoa');
  await page.getByLabel(s.page.set.country, { exact: true }).fill('CI');
  await page.getByRole('button', { name: s.page.run }).click();
}

test('example plot: forest share headline, map over the 2020 layer, one row per plot (EN, light)', async ({ page }, info) => {
  await runExample(page, en);
  await expect(page.getByTestId('forest-headline')).toHaveText('29 % forest on 31 Dec 2020', { timeout: 30_000 });
  await expect(page.locator('svg.cutoff-map image')).toHaveCount(1);
  await expect(page.locator('ul.cutoff-rows button.cutoff-row')).toHaveCount(2);
  // Forest in 2020 maps to Needs review through config (screening.outcomes.forest), never Blocked.
  await expect(page.locator('.cutoff-focus-title')).toContainText(en.outcome.review);
  await expect(page.getByText(en.screening.signal.forest.split(':')[0]!)).toBeVisible();
  await expect(page.getByTestId('nothing-to-fix')).toHaveText(en.page.detail.nothingForest);
  await expect(page.getByText('Not a compliance decision.').first()).toBeVisible();
  await noSideScroll(page);
  await shot(page, 'en-light', info.project.name);
  // The point plot is screened with the assumed buffer and says so.
  await page.locator('button.cutoff-row', { hasText: 'DEMO-PLOT-08' }).click();
  await expect(page.getByText(en.screening.assumedBuffer.replace('{ha}', '4'))).toBeVisible();
  await expect(page.locator('svg.cutoff-map circle.cutoff-map-buffer')).toHaveCount(1);
});

test('Malay in the dark theme', async ({ page }, info) => {
  await runExample(page, ms, '?lang=ms&theme=dark');
  await expect(page.getByTestId('forest-headline')).toHaveText('29 % hutan pada 31 Dis 2020', { timeout: 30_000 });
  await expect(page.locator('html')).toHaveAttribute('lang', 'ms');
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(255, 255, 255)');
  await noSideScroll(page);
  await shot(page, 'ms-dark', info.project.name);
});

test('a map that does not answer gives Needs review and «Re-run live», not Blocked', async ({ page }) => {
  await runExample(page, en, '?wms=down');
  await expect(page.getByTestId('forest-headline')).toHaveText(en.page.headlineUnavailable, { timeout: 30_000 });
  await expect(page.getByRole('button', { name: en.screening.rerun })).toBeVisible();
  await expect(page.locator('.cutoff-focus-title')).toContainText(en.outcome.review);
  await expect(page.locator('.cutoff-focus-title')).not.toContainText(en.outcome.blocked);
});

test('a broken file is blocked with the reason and the fix', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel(en.page.file.paste).fill('{"type": "FeatureCollection", "features": [');
  await page.getByRole('button', { name: en.page.run }).click();
  await expect(page.getByText(en.page.summary.file)).toBeVisible();
  await expect(page.getByText(en.checks.G1.invalidJson.fix)).toBeVisible();
  await expect(page.locator('.cutoff-summary')).toContainText(en.outcome.blocked);
});

test('checking with nothing pasted asks for a file', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: en.page.run }).click();
  await expect(page.getByText(en.page.file.empty)).toBeVisible();
  await expect(page.getByLabel(en.page.file.paste)).toHaveAttribute('aria-invalid', 'true');
});

test('320 px wide: no side scroll with results and an opened citation', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await runExample(page, en);
  await expect(page.getByTestId('forest-headline')).toHaveText(/forest on 31 Dec 2020/, { timeout: 30_000 });
  await page.locator('details.cutoff-passed > summary').click();
  const cite = page.locator('details.cutoff-cite summary').first();
  await cite.scrollIntoViewIfNeeded();
  await cite.click();
  await noSideScroll(page);
  await shot(page, 'en-320', info.project.name);
});
