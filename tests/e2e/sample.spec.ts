/// <reference lib="dom" />
// One-click sample end to end (PELAN C9, PRD §5.7, H2) in the preview: real resolver code over memory storage and a
// stand-in Jira. Each test is its own Jira site (?site=), so loading and removing never meet another test.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };
import data from '../../data/sample.json' with { type: 'json' };

const bukti = process.env.C9_BUKTI_DIR;
const shot = async (page: Page, name: string, project: string) => {
  if (bukti) await page.screenshot({ path: path.join(bukti, `${name}-${project}.png`), fullPage: true });
};
const noSideScroll = async (page: Page, where: string) => {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(o.sw, `${where}: scrollWidth ${o.sw} > clientWidth ${o.cw}`).toBeLessThanOrEqual(o.cw);
};
const fillT = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(p[k]));
const siteName = (project: string) => `s${Date.now().toString(36)}${project.slice(0, 3)}`;
const WORD = en.panel.outcome as Record<string, string>;

async function sampleState(page: Page, site: string) {
  const res = await page.request.post('/__invoke', { headers: { 'content-type': 'application/json', 'x-pratonton-site': site }, data: { functionKey: 'sample.state', payload: {} } });
  return (await res.json()) as { loaded: { issues: { id: string; key: string; ref: string }[]; setIds: string[] } | null };
}

test('Load sample → five shipments with the three decisions → Remove sample after one clear confirmation', async ({ page }, info) => {
  test.setTimeout(150_000);
  const site = siteName(info.project.name);
  await page.goto(`/?site=${site}`);
  const strip = page.getByTestId('sample');
  await expect(strip.getByRole('heading', { name: en.sample.title })).toBeVisible();
  await expect(strip).toContainText(en.sample.notice);
  await shot(page, 'c9-1-empty', info.project.name);
  await strip.getByRole('button', { name: en.sample.load }).click();

  await expect(strip.getByRole('heading', { name: fillT(en.sample.loaded, { project: 'CUT' }) })).toBeVisible({ timeout: 30_000 });
  const rows = strip.locator('.cutoff-sample-list li');
  await expect(rows).toHaveCount(data.shipments.length);
  for (const [n, sh] of data.shipments.entries()) {
    await expect(rows.nth(n)).toContainText(sh.summary);
    await expect(rows.nth(n)).toContainText(WORD[sh.decision]!);
  }
  await noSideScroll(page, 'loaded');
  await shot(page, 'c9-2-loaded', info.project.name);

  // The panel on each shipment work item shows the decision the strip (and docs/JUDGES.md) states.
  const state = await sampleState(page, site);
  expect(state.loaded?.issues).toHaveLength(data.shipments.length);
  for (const [n, issue] of state.loaded!.issues.entries()) {
    await page.goto(`/panel/?issue=${issue.id}&site=${site}`);
    await expect(page.getByTestId('verdict')).toContainText(WORD[data.shipments[n]!.decision]!, { timeout: 20_000 });
    if (n === 2) await shot(page, 'c9-3-panel-review', info.project.name);
    // A plot with a blocked outline was never sent to the map: the panel must not say the map failed to answer.
    if (n === 3) await expect(page.getByTestId('panel-forest')).toHaveText(en.page.headlineNotScreened);
  }

  await page.goto(`/?site=${site}`);
  await strip.getByRole('button', { name: en.sample.remove }).click();
  const confirm = page.getByRole('alertdialog', { name: en.sample.confirmTitle });
  await expect(confirm).toContainText(fillT(en.sample.confirmBody, { issues: 5, sets: data.sets.length }));
  await expect(confirm).toContainText(fillT(en.sample.confirmProject, { key: 'CUT' }));
  await noSideScroll(page, 'confirm');
  await page.setViewportSize({ width: 320, height: 800 });
  await noSideScroll(page, 'confirm at 320 px');
  await shot(page, 'c9-4-confirm-320', info.project.name);
  await confirm.getByRole('button', { name: en.sample.confirm }).click();

  const plots = data.sets.reduce((n, s) => n + s.plots.length, 0);
  const links = data.shipments.reduce((n, s) => n + s.sets.length, 0);
  await expect(page.getByTestId('sample-status')).toContainText(fillT(en.sample.removed, { issues: 5, sets: data.sets.length, plots, links, evidence: 0 }), { timeout: 30_000 });
  await expect(page.getByTestId('sample-status')).toContainText(fillT(en.sample.removedProject, { key: 'CUT' }));
  await expect(strip.getByRole('heading', { name: en.sample.title })).toBeVisible();
  await noSideScroll(page, 'removed at 320 px');
  await shot(page, 'c9-5-removed-320', info.project.name);
  expect((await sampleState(page, site)).loaded).toBeNull();
  await page.goto(`/panel/?issue=${state.loaded!.issues[0]!.id}&site=${site}`);
  await expect(page.getByTestId('verdict')).toContainText(en.panel.reason.noLink);

  // Start over: the project comes back from the trash with the same work items (and the same keys as docs/JUDGES.md).
  await page.goto(`/?site=${site}`);
  await strip.getByRole('button', { name: en.sample.load }).click();
  await expect(rows).toHaveCount(data.shipments.length, { timeout: 30_000 });
  expect((await sampleState(page, site)).loaded!.issues).toEqual(state.loaded!.issues);
});

test('a user who may not create projects picks one (Malay), and «Re-run live» reads the map for every screened plot', async ({ page }, info) => {
  test.setTimeout(150_000);
  const site = siteName(info.project.name);
  await page.goto(`/?site=${site}&cut=forbidden&lang=ms&theme=dark`);
  const strip = page.getByTestId('sample');
  await strip.getByRole('button', { name: ms.sample.load }).click();
  await expect(strip).toContainText(fillT(ms.sample.pickProject, { key: 'CUT' }));
  await page.getByLabel(ms.sample.pickLabel).selectOption('OPS');
  await shot(page, 'c9-6-pick-ms-dark', info.project.name);
  await strip.getByRole('button', { name: ms.sample.pickLoad }).click();
  await expect(strip.getByRole('heading', { name: fillT(ms.sample.loaded, { project: 'OPS' }) })).toBeVisible({ timeout: 30_000 });
  await expect(strip.locator('.cutoff-sample-list li').first()).toContainText('OPS-');

  const screened = (data.sets as { plots: { screening: unknown }[] }[]).flatMap((s) => s.plots).filter((p) => p.screening).length;
  await strip.getByRole('button', { name: ms.sample.rescreen }).click();
  await expect(page.getByTestId('sample-status')).toHaveText(fillT(ms.sample.rescreened, { done: screened, total: screened }), { timeout: 90_000 });
  await noSideScroll(page, 'rescreened');
  await shot(page, 'c9-7-rescreened-ms-dark', info.project.name);

  await strip.getByRole('button', { name: ms.sample.remove }).click();
  const confirm = page.getByRole('alertdialog', { name: ms.sample.confirmTitle });
  await expect(confirm).not.toContainText(fillT(ms.sample.confirmProject, { key: 'OPS' }));
  await confirm.getByRole('button', { name: ms.sample.cancel }).click();
  await expect(confirm).toHaveCount(0);
  expect((await sampleState(page, site)).loaded).not.toBeNull();
});

test('Jira refuses the removal: the strip says what is left and Load sample completes it', async ({ page }, info) => {
  test.setTimeout(150_000);
  const site = siteName(info.project.name);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/?site=${site}&cut=kept`);
  const strip = page.getByTestId('sample');
  await strip.getByRole('button', { name: en.sample.load }).click();
  await expect(strip.getByRole('heading', { name: fillT(en.sample.loaded, { project: 'CUT' }) })).toBeVisible({ timeout: 30_000 });
  await strip.getByRole('button', { name: en.sample.remove }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: en.sample.confirm }).click();
  await expect(strip.getByRole('heading', { name: fillT(en.sample.partial, { project: 'CUT' }) })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('sample-status')).toContainText(fillT(en.sample.notRemoved, { keys: 'CUT-1, CUT-2, CUT-3, CUT-4, CUT-5' }));
  for (const w of Object.values(WORD)) await expect(strip.locator('.cutoff-sample-list')).not.toContainText(w);
  await expect(strip.getByRole('button', { name: en.sample.rescreen })).toHaveCount(0);
  await noSideScroll(page, 'partial at 320 px');
  await shot(page, 'c9-8-partial-320', info.project.name);
  await strip.getByRole('button', { name: en.sample.load }).click();
  await expect(strip.getByRole('heading', { name: fillT(en.sample.loaded, { project: 'CUT' }) })).toBeVisible({ timeout: 30_000 });
  await expect(strip.locator('.cutoff-sample-list li').nth(2)).toContainText(WORD.review!);
});
