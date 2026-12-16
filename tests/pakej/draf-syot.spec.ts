/// <reference lib="dom" />
// Stand-in pictures for the judge video until the captures in Jira arrive (PELAN J3b): one per entry of video/shots.json,
// same file name and size, so the real capture replaces it without touching the film. App screens are the real UI in the
// preview; a screen only Jira or Rovo can show is a card marked «Draft», never an imitation. drafts.json lists their
// sha256: `node scripts/semak-syot.mjs --final` fails while one of them is still in video/assets.
//   PAKEJ_KELUAR=<folder> npx playwright test -c tests/pakej/playwright.config.ts draf-syot
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import en from '../../locales/en.json' with { type: 'json' };
import { wordsOf, type ShotList } from '../../scripts/semak-syot.mjs';

const out = process.env.PAKEJ_KELUAR;
const list = JSON.parse(readFileSync(new URL('../../video/shots.json', import.meta.url), 'utf8')) as ShotList;
const site = `draf${Date.now().toString(36)}`;
const invoke = { headers: { 'content-type': 'application/json', 'x-pratonton-site': site } };
type Shot = ShotList['shots'][number];

/** Scrolls so that the element starts `gap` px under the top edge. */
const toTop = (at: Locator, gap = 24) => at.evaluate((el, g) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - g), gap);

async function openPanel(page: Page, shot: Shot, theme = '') {
  const state = (await (await page.request.post('/__invoke', { ...invoke, data: { functionKey: 'sample.state', payload: {} } })).json()) as { loaded: { issues: { id: string }[] } };
  await page.goto(`/panel/?issue=${state.loaded.issues[Number(shot.shipment!.split('-')[1]) - 1]!.id}&site=${site}${theme}`);
  await expect(page.getByTestId('verdict')).toContainText(en.panel.outcome[shot.decision as keyof typeof en.panel.outcome], { timeout: 30_000 });
}

const fillForm = async (page: Page) => {
  await page.getByLabel(en.page.set.supplier).fill('Demo Cocoa Farms (sample)');
  await page.getByLabel(en.page.set.commodity).selectOption('cocoa');
  await page.getByLabel(en.page.set.country, { exact: true }).fill('CI');
  await page.getByLabel(en.page.set.periodStart).fill('2026-01-01');
  await page.getByLabel(en.page.set.periodEnd).fill('2026-06-30');
  await page.getByRole('button', { name: en.page.file.example }).click();
};

const screens: Record<string, (page: Page, shot: Shot) => Promise<void>> = {
  '01-paste.png': async (page) => {
    await page.goto(`/?site=${site}`);
    await fillForm(page);
    await toTop(page.getByLabel(en.page.set.supplier), 90);
  },
  '02-forest-map.png': async (page) => {
    await page.goto(`/?site=${site}`);
    await fillForm(page);
    await page.getByRole('button', { name: en.page.run }).click();
    await expect(page.getByTestId('forest-headline')).toContainText('%', { timeout: 30_000 });
    await toTop(page.locator('svg.cutoff-map'), 120);
  },
  '03-sample-loaded.png': async (page) => {
    await page.goto(`/?site=${site}`);
    await expect(page.getByTestId('sample').locator('.cutoff-sample-list li')).toHaveCount(5, { timeout: 30_000 });
  },
  '04-blocked.png': (page, shot) => openPanel(page, shot),
  '05-blocked-source.png': async (page, shot) => {
    await openPanel(page, shot);
    await page.locator('details.cutoff-cite > summary').first().click();
  },
  '06-review-forest.png': async (page, shot) => {
    await openPanel(page, shot);
    const row = page.locator('ul.cutoff-reasons > li', { hasText: 'SCU-007' }).filter({ hasText: en.panel.actor.compliance }).last();
    await row.getByRole('button', { name: en.panel.map.pick }).click();
    await expect(page.getByTestId('panel-forest')).toContainText('100', { timeout: 30_000 });
    await toTop(page.getByRole('heading', { name: en.panel.map.heading }), 110);
  },
  '07-review-reasons.png': (page, shot) => openPanel(page, shot),
  '08-follow-up.png': async (page, shot) => {
    await openPanel(page, shot);
    await page.getByRole('button', { name: en.panel.tasks.create }).click();
    await toTop(page.getByTestId('tasks-confirm'), 110);
  },
  '09-related-work.png': async (page, shot) => {
    await openPanel(page, shot);
    await page.getByRole('button', { name: en.panel.tasks.create }).click();
    await page.getByTestId('tasks-confirm').getByRole('button').first().click();
    const related = page.getByTestId('related-work');
    await expect(page.getByTestId('tasks-confirm')).toHaveCount(0, { timeout: 30_000 });
    await expect(async () => {
      await related.getByRole('button').first().click();
      await expect(page.getByTestId('related-children').locator('li')).toHaveCount(3, { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await toTop(related, 110);
  },
  '14-export.png': async (page, shot) => {
    await openPanel(page, shot);
    const box = page.getByTestId('export');
    await box.getByRole('button', { name: en.panel.export.button, exact: true }).click();
    await expect(page.getByTestId('export-files')).toBeVisible({ timeout: 30_000 });
    await toTop(box, 110);
  },
  '15-complete.png': (page, shot) => openPanel(page, shot),
  '16-blocked-dark.png': (page, shot) => openPanel(page, shot, '&theme=dark'),
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const card = (shot: Shot) => `<body style="margin:0;background:#fffcf6;color:#181818;font:500 26px/1.5 Figtree,system-ui,sans-serif">
  <div style="margin:72px 96px"><p style="font-size:44px;font-weight:800;margin:0 0 12px">Draft: the capture ${shot.file} goes here</p>
  <p style="color:#5f5e5a;margin:0 0 40px">${esc(shot.open)}</p>
  <p style="margin:0 0 12px">It must show:</p><ul style="margin:0;padding-left:28px">${shot.visible.map((v) => `<li>${esc(wordsOf(v, en))}</li>`).join('')}</ul></div></body>`;

async function capture(browser: Browser, baseURL: string, shot: Shot) {
  const scale = shot.zoom / 100;
  const context = await browser.newContext({ baseURL, deviceScaleFactor: scale, viewport: { width: list.size.width / scale, height: list.size.height / scale } });
  const page = await context.newPage();
  const screen = screens[shot.file];
  if (screen) await screen(page, shot);
  else await page.setContent(card(shot));
  // Jira leaves a margin around the panel; the preview has none
  if (shot.shipment) await page.addStyleTag({ content: 'body { padding: 0 48px; }' });
  await page.waitForTimeout(300);
  const png = await page.screenshot({ path: path.join(out!, shot.file) });
  await context.close();
  return createHash('sha256').update(png).digest('hex');
}

test('stand-in pictures for every shot', async ({ browser, request, baseURL }) => {
  test.setTimeout(400_000); // sixteen captures on a shared host
  expect(out, 'set PAKEJ_KELUAR').toBeTruthy();
  const page = await browser.newPage({ baseURL: baseURL! });
  await page.goto(`/?site=${site}`);
  await page.getByTestId('sample').getByRole('button', { name: en.sample.load }).click();
  await expect(page.getByTestId('sample').locator('.cutoff-sample-list li')).toHaveCount(5, { timeout: 30_000 });
  await page.close();
  expect((await request.post('/__invoke', { ...invoke, data: { functionKey: 'sample.state', payload: {} } })).ok()).toBe(true);
  // 09 creates sub-tasks, so it runs after the pictures of the same work item without them
  const drafts: Record<string, string> = {};
  for (const shot of list.shots) drafts[shot.file] = await capture(browser, baseURL!, shot);
  writeFileSync(path.join(out!, 'drafts.json'), `${JSON.stringify(drafts, null, 2)}\n`);
});
