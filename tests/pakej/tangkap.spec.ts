/// <reference lib="dom" />
// Product stills for the judge deck and video (PELAN J1): every picture is the real UI in the preview, never a mock-up.
// Writes PNGs to $PAKEJ_KELUAR (required). Page shots at 1280×720 (×1.5 = 1920×1080); panel shots at the panel's own width.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import en from '../../locales/en.json' with { type: 'json' };

const out = process.env.PAKEJ_KELUAR;
const site = `pakej${Date.now().toString(36)}`;
const WORD = en.panel.outcome as Record<string, string>;
const snap = (page: Page, name: string) => page.screenshot({ path: path.join(out!, `${name}.png`) });

async function issues(page: Page) {
  const res = await page.request.post('/__invoke', { headers: { 'content-type': 'application/json', 'x-pratonton-site': site }, data: { functionKey: 'sample.state', payload: {} } });
  return ((await res.json()) as { loaded: { issues: { id: string; key: string }[] } }).loaded.issues;
}

async function checkExample(page: Page, query: string) {
  await page.goto(`/?site=${site}${query}`);
  await page.getByRole('button', { name: en.page.file.example }).click();
  await page.getByLabel(en.page.set.commodity).selectOption('cocoa');
  await page.getByLabel(en.page.set.country, { exact: true }).fill('CI');
  await page.getByRole('button', { name: en.page.run }).click();
  await expect(page.getByTestId('forest-headline')).toContainText('%', { timeout: 30_000 });
  await page.locator('svg.cutoff-map').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -140));
}

test('judge package stills', async ({ page }) => {
  expect(out, 'set PAKEJ_KELUAR').toBeTruthy();
  await page.goto(`/?site=${site}`);
  const strip = page.getByTestId('sample');
  await expect(strip.getByRole('heading', { name: en.sample.title })).toBeVisible();
  await snap(page, 'halaman-kosong');

  await strip.getByRole('button', { name: en.sample.load }).click();
  await expect(strip.locator('.cutoff-sample-list li')).toHaveCount(5, { timeout: 30_000 });
  await strip.scrollIntoViewIfNeeded();
  await snap(page, 'contoh-dimuat');

  await checkExample(page, '');
  await snap(page, 'semakan-terang');
  await checkExample(page, '&theme=dark');
  await snap(page, 'semakan-gelap');

  const list = await issues(page);
  await page.setViewportSize({ width: 760, height: 900 });
  const panel = async (n: number, word: string, name: string) => {
    await page.goto(`/panel/?issue=${list[n]!.id}&site=${site}`);
    await expect(page.getByTestId('verdict')).toContainText(word, { timeout: 20_000 });
    await snap(page, name);
  };
  await panel(3, WORD.blocked!, 'panel-disekat');
  await panel(2, WORD.review!, 'panel-semakan');
  await panel(0, WORD.complete!, 'panel-lengkap');
  const exporter = page.getByTestId('export');
  await exporter.getByRole('button', { name: en.panel.export.button, exact: true }).click();
  await expect(page.getByTestId('export-status')).toBeVisible({ timeout: 30_000 });
  await exporter.scrollIntoViewIfNeeded();
  await snap(page, 'panel-eksport');

  // Bonus slide: the sub-tasks a decision creates, read back through Teamwork Graph on the shipment that needs review.
  await panel(2, WORD.review!, 'panel-semakan');
  await page.getByRole('button', { name: en.panel.tasks.create }).click();
  await page.getByTestId('tasks-confirm').getByRole('button').first().click();
  await expect(page.getByTestId('tasks-confirm')).toHaveCount(0, { timeout: 30_000 });
  const related = page.getByTestId('related-work');
  await expect(async () => {
    await related.getByRole('button').first().click();
    await expect(page.getByTestId('related-children').locator('li')).toHaveCount(3, { timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
  await related.evaluate((el) => { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -24); });
  await snap(page, 'panel-related');
});
