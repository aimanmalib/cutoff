/// <reference lib="dom" />
// Shipment panel and admin page end to end (PELAN C7) in the preview: real resolver code over memory storage.
// Page: check the example set → Save plot set. Panel (its own work item per test): Blocked → link → Needs review →
// follow-up sub-tasks (with confirmation) → evidence for every forest plot. Each test uses its own supplier and work item.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import en from '../../locales/en.json' with { type: 'json' };
import ms from '../../locales/ms.json' with { type: 'json' };

const bukti = process.env.C7_BUKTI_DIR;
const shot = async (page: Page, name: string, project: string) => {
  if (bukti) await page.screenshot({ path: path.join(bukti, `${name}-${project}.png`), fullPage: true });
};
const noSideScroll = async (page: Page) => {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(o.sw, `scrollWidth ${o.sw} > clientWidth ${o.cw}`).toBeLessThanOrEqual(o.cw);
};
// PRD §5.5: every reason shows who acts and its source (a legal quote, or the good-practice note when there is none).
const everyReasonSourcedWithActor = async (page: Page, s: typeof en) => {
  const rows = page.locator('ul.cutoff-reasons > li');
  const n = await rows.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const row = rows.nth(i);
    await expect(row.locator('.cutoff-actor')).toHaveText(new RegExp(`^(${s.panel.actor.supplier}|${s.panel.actor.compliance})$`));
    const source = row.locator('details.cutoff-cite > summary', { hasText: `${s.page.detail.source}:` });
    if ((await source.count()) === 0) await expect(row).toContainText(s.page.detail.goodPractice);
  }
};
const fillT = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(p[k]));

async function saveExampleSet(page: Page, supplier: string): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: en.page.file.example }).click();
  await page.getByLabel(en.page.set.supplier).fill(supplier);
  await page.getByLabel(en.page.set.commodity).selectOption('cocoa');
  await page.getByLabel(en.page.set.country, { exact: true }).fill('CI');
  await page.getByLabel(en.page.set.periodStart).fill('2026-01-01');
  await page.getByLabel(en.page.set.periodEnd).fill('2026-06-30');
  await page.getByRole('button', { name: en.page.run }).click();
  await expect(page.getByTestId('forest-headline')).toHaveText(/forest on 31 Dec 2020/, { timeout: 30_000 });
  const save = page.getByRole('button', { name: en.page.save.button });
  await expect(save).toBeEnabled({ timeout: 30_000 });
  await save.click();
  await expect(page.getByTestId('save-status')).toHaveText(en.page.save.saved, { timeout: 30_000 });
}

test('save a set, link it to a shipment, create follow-ups, record evidence → only the supplier\'s fix is left', async ({ page }, info) => {
  test.setTimeout(150_000); // page check + save + panel round trips in one test; the host is shared
  const tag = `${info.project.name}-${Date.now()}`;
  const supplier = `Koperasi Contoh ${tag}`;
  const issue = String(20000 + Math.floor(Math.random() * 70000));
  await saveExampleSet(page, supplier);

  await page.goto(`/panel/?issue=${issue}`);
  const verdict = page.getByTestId('verdict');
  await expect(verdict).toContainText(en.panel.outcome.blocked);
  await expect(verdict).toContainText(en.panel.reason.noLink);

  const option = page.locator('#cutoff-link-set option', { hasText: supplier });
  await page.locator('#cutoff-link-set').selectOption(await option.getAttribute('value'));
  await page.getByLabel(en.panel.sets.quantity).fill('1200');
  await page.getByRole('button', { name: en.panel.sets.link }).click();
  await expect(page.getByTestId('panel-status')).toHaveText(en.panel.sets.linked);
  await expect(page.getByTestId('linked-sets')).toContainText(supplier);
  await expect(page.getByTestId('linked-sets')).toContainText('1,200 kg');

  // The example plot is 29 % forest in 2020: evidence is needed, so Needs review (never Blocked), compliance acts.
  await expect(verdict).toContainText(en.panel.outcome.review);
  await expect(page.getByText(en.panel.actor.compliance).first()).toBeVisible();
  await expect(page.getByTestId('panel-forest')).toHaveText('29 % forest on 31 Dec 2020');
  await expect(page.locator('svg.cutoff-map image')).toHaveCount(1);
  await expect(page.getByText('Not a compliance decision.').first()).toBeVisible();
  await everyReasonSourcedWithActor(page, en);
  await noSideScroll(page);
  await shot(page, 'panel-review', info.project.name);

  // Follow-up tasks ask first, then create sub-tasks.
  await page.getByRole('button', { name: en.panel.tasks.create }).click();
  const confirm = page.getByTestId('tasks-confirm');
  await expect(confirm).toBeVisible();
  await noSideScroll(page);
  await confirm.getByRole('button', { name: /^Create \d+ sub-tasks$/ }).click();
  await expect(page.getByTestId('panel-status')).toContainText(/^Created CUT-\d+/);
  // The new sub-tasks come back under «Related work» (Teamwork Graph curated query; the preview stands in for it).
  const created = ((await page.getByTestId('panel-status').textContent()) ?? '').match(/CUT-\d+/g) ?? [];
  // C9s: the same follow-ups are not offered again; the panel names the sub-tasks that already exist.
  await expect(page.getByRole('button', { name: en.panel.tasks.create })).toHaveCount(0);
  for (const key of created) await expect(page.getByTestId('tasks-existing')).toContainText(key);
  const children = page.getByTestId('related-children');
  for (const key of created) await expect(children.getByRole('link', { name: fillT(en.panel.related.open, { key }) })).toBeVisible();
  await expect(children.locator('li')).toHaveCount(created.length);
  await noSideScroll(page);
  await shot(page, 'panel-related', info.project.name);

  // Evidence for every forest plot clears the review.
  while ((await page.getByRole('button', { name: en.panel.evidence.open }).count()) > 0) {
    await page.getByRole('button', { name: en.panel.evidence.open }).first().click();
    await page.getByLabel(en.panel.evidence.label).fill('Land title from 2018 and a 2026 field visit report, both in the supplier folder.');
    await page.getByRole('button', { name: en.panel.evidence.save }).click();
    await expect(page.getByTestId('panel-status')).toHaveText(en.panel.evidence.saved);
  }
  // Forest evidence is in; the example file keeps one 5-decimal plot on purpose (G3), so the supplier still acts and
  // the shipment stays Needs review: Evidence complete needs a clean file (covered by tests/shipment/decision.test.ts).
  await expect(page.getByRole('button', { name: en.panel.evidence.open })).toHaveCount(0);
  await expect(page.getByText(fillT(en.panel.counts, { plots: 2, evidenced: 2 }))).toBeVisible();
  await expect(verdict).toContainText(en.panel.outcome.review);
  await expect(verdict).toContainText('DEMO-PLOT-08');
  await expect(page.getByText(en.panel.actor.supplier).first()).toBeVisible();
  await expect(page.getByTestId('evidence-list')).toContainText(fillT(en.panel.evidence.by, { who: en.panel.evidence.you, at: '' }).trim().split(' on')[0]!);
  await page.locator('details.cutoff-history > summary').click();
  await expect(page.locator('details.cutoff-history')).toContainText(en.panel.history.action['evidence.add']);
  await expect(page.locator('details.cutoff-history li').first()).toContainText(fillT(en.panel.history.entry, { action: en.panel.history.action['evidence.add'], who: en.panel.evidence.you, at: '' }).trim());
  await everyReasonSourcedWithActor(page, en);
  await shot(page, 'panel-evidenced', info.project.name);
});

test('export: one clean GeoJSON per country + evidence summary; label «Export», no «Submit»', async ({ page }, info) => {
  test.setTimeout(150_000);
  const tag = `${info.project.name}-${Date.now()}`;
  const supplier = `Koperasi Eksport ${tag}`;
  const issue = String(20000 + Math.floor(Math.random() * 70000));
  await saveExampleSet(page, supplier);
  await page.goto(`/panel/?issue=${issue}`);
  const exporter = page.getByTestId('export');
  await expect(exporter.getByRole('button', { name: en.panel.export.button, exact: true })).toBeDisabled();
  await page.locator('#cutoff-link-set').selectOption(await page.locator('#cutoff-link-set option', { hasText: supplier }).getAttribute('value'));
  await page.getByRole('button', { name: en.panel.sets.link }).click();
  await expect(page.getByTestId('linked-sets')).toContainText(supplier, { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /submit/i })).toHaveCount(0);
  await exporter.getByRole('button', { name: en.panel.export.button, exact: true }).click();
  await expect(page.getByTestId('export-status')).toHaveText(en.panel.export.doneOne, { timeout: 30_000 });
  const key = `CUT-${Number(issue) - 10000}`;
  const file = page.getByTestId('export-files').getByRole('link', { name: `${key}-CI-plots.geojson` });
  await expect(file).toHaveAttribute('download', `${key}-CI-plots.geojson`);
  const geojson = await file.evaluate(async (a: HTMLAnchorElement) => (await fetch(a.href)).text());
  const fc = JSON.parse(geojson) as { type: string; features: { properties: Record<string, unknown> }[] };
  expect(fc.type).toBe('FeatureCollection');
  expect(fc.features.length).toBeGreaterThan(0);
  for (const f of fc.features) expect(f.properties).toMatchObject({ ProducerName: supplier, ProducerCountry: 'CI' });
  const summary = exporter.getByRole('link', { name: en.panel.export.summaryDownload });
  const html = await summary.evaluate(async (a: HTMLAnchorElement) => (await fetch(a.href)).text());
  expect(html).toContain(fillT(en.panel.export.doc.title, { key }));
  expect(html).toContain(en.panel.export.doc.notice);
  await expect(page.locator('details.cutoff-history')).toContainText(en.panel.history.action['shipment.export']);
  await noSideScroll(page);
  await shot(page, 'panel-export', info.project.name);
});

test('panel in Malay, dark, 320 px: blocked with no set, link form and history open without side scroll', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`/panel/?lang=ms&theme=dark&issue=${90000 + Math.floor(Math.random() * 9000)}`);
  await expect(page.getByTestId('verdict')).toContainText(ms.panel.outcome.blocked);
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  // No set linked is itself a reason: who acts and the source that asks for every plot of a shipment.
  const reason = page.locator('ul.cutoff-reasons > li', { hasText: ms.panel.reason.noLink });
  await expect(reason.locator('.cutoff-actor')).toHaveText(ms.panel.actor.compliance);
  await expect(reason.locator('details.cutoff-cite > summary')).toContainText(`${ms.page.detail.source}: EUDR FAQ 1.3`);
  await everyReasonSourcedWithActor(page, ms as typeof en);
  // Nothing created yet: «Related work» says where follow-up tasks will appear.
  await expect(page.getByTestId('related-empty')).toContainText(ms.panel.related.empty.split(' {key}')[0]!);
  await page.locator('details.cutoff-history > summary').click();
  await noSideScroll(page);
  await shot(page, 'panel-ms-dark-320', info.project.name);
});

test('Related work, Malay dark 320 px: a group Teamwork Graph could not read is named, not called empty', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  let items: unknown[] = [];
  await page.route('**/__invoke', async (route) => {
    if ((route.request().postDataJSON() as { functionKey?: string }).functionKey !== 'shipment.related') return route.continue();
    const real = (await (await route.fetch()).json()) as { data?: unknown };
    const reply = { state: 'ok', issueKey: 'CUT-3', groups: [{ key: 'children', items, more: false, incomplete: false }, { key: 'linked', items: [], more: false, incomplete: true }] };
    await route.fulfill({ json: 'data' in real ? { ...real, data: reply } : reply });
  });
  await page.goto(`/panel/?lang=ms&theme=dark&issue=${80000 + Math.floor(Math.random() * 9000)}`);
  const note = page.getByTestId('related-incomplete');
  await expect(note).toHaveText(fillT(ms.panel.related.incomplete, { groups: ms.panel.related.groups.linked }));
  await expect(page.getByTestId('related-empty')).toHaveCount(0);
  items = [{ key: 'CUT-6', summary: 'Baiki enam digit perpuluhan', status: 'To Do', category: 'new' }];
  await page.getByRole('button', { name: ms.panel.related.refresh }).click();
  await expect(page.getByTestId('related-children').locator('li')).toHaveCount(1);
  await expect(note).toBeVisible();
  await noSideScroll(page);
  await note.scrollIntoViewIfNeeded();
  await shot(page, 'related-incomplete-ms-dark-320', info.project.name);
});

test('Related work, English 320 px: a read Teamwork Graph does not offer on the site is named as such, not an error and not empty', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  // N1j: production 19 Dec answered every group «not implemented»; the resolver now returns both groups as not offered.
  await page.route('**/__invoke', async (route) => {
    if ((route.request().postDataJSON() as { functionKey?: string }).functionKey !== 'shipment.related') return route.continue();
    const real = (await (await route.fetch()).json()) as { data?: unknown };
    const group = (key: string) => ({ key, items: [], more: false, incomplete: false, unsupported: true });
    const reply = { state: 'ok', issueKey: 'CUT-3', groups: [group('children'), group('linked')] };
    await route.fulfill({ json: 'data' in real ? { ...real, data: reply } : reply });
  });
  await page.goto(`/panel/?lang=en&issue=${70000 + Math.floor(Math.random() * 9000)}`);
  const note = page.getByTestId('related-not-offered');
  const groups = new Intl.ListFormat('en', { type: 'unit' }).format([en.panel.related.groups.children, en.panel.related.groups.linked]);
  await expect(note).toHaveText(fillT(en.panel.related.notOffered, { groups }));
  await expect(page.getByTestId('related-empty')).toHaveCount(0);
  await expect(page.getByTestId('related-unavailable')).toHaveCount(0);
  await expect(page.getByTestId('related-incomplete')).toHaveCount(0);
  await noSideScroll(page);
  await note.scrollIntoViewIfNeeded();
  await shot(page, 'related-not-offered-en-320', info.project.name);
});

test('Related work, Malay dark 320 px: sub-tasks from the project list, the one not read is named, links are not offered', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 720 });
  // V11: the hierarchy query is not offered, so the sub-tasks come from the project's list of recent work items.
  await page.route('**/__invoke', async (route) => {
    if ((route.request().postDataJSON() as { functionKey?: string }).functionKey !== 'shipment.related') return route.continue();
    const real = (await (await route.fetch()).json()) as { data?: unknown };
    const base = { more: false, incomplete: false };
    const items = ['CUT-6', 'CUT-7'].map((key) => ({ key, summary: 'Baiki poligon yang garisnya bersilang', status: 'To Do', category: 'new' }));
    const groups = [{ ...base, key: 'children', items, unsupported: false, fromProject: { first: 25, notRead: ['CUT-8', 'CUT-9'] } }, { ...base, key: 'linked', items: [], unsupported: true }];
    const reply = { state: 'ok', issueKey: 'CUT-3', groups };
    await route.fulfill({ json: 'data' in real ? { ...real, data: reply } : reply });
  });
  await page.goto(`/panel/?lang=ms&theme=dark&issue=${60000 + Math.floor(Math.random() * 9000)}`);
  await expect(page.getByTestId('related-children').locator('li')).toHaveCount(2);
  await expect(page.getByTestId('related-work')).toContainText(ms.panel.related.fromProject);
  await expect(page.getByTestId('related-not-read')).toHaveText(fillT(ms.panel.related.notRead, { count: '25', keys: 'CUT-8, CUT-9' }));
  await expect(page.getByTestId('related-partly')).toHaveText(fillT(ms.panel.related.notOffered, { groups: ms.panel.related.groups.linked }));
  await expect(page.getByTestId('related-incomplete')).toHaveCount(0);
  await noSideScroll(page);
  await page.getByTestId('related-partly').scrollIntoViewIfNeeded();
  await shot(page, 'related-project-ms-dark-320', info.project.name);
});

test('admin page: settings save and appear in the activity list', async ({ page }, info) => {
  await page.goto('/admin/');
  const pct = page.getByLabel(en.admin.threshold);
  await expect(pct).toHaveValue(/\d/);
  // Save the value as it is: other tests run against the same preview and the default threshold.
  await page.getByRole('button', { name: en.admin.save }).click();
  await expect(page.getByTestId('admin-status')).toHaveText(en.admin.saved);
  await expect(page.locator('.cutoff-activity')).toContainText(en.admin.action['admin.save']);
  await expect(page.locator('.cutoff-activity li').first()).toContainText(fillT(en.admin.entry, { action: en.admin.action['admin.save'], who: en.panel.evidence.you, at: '' }).trim());
  await noSideScroll(page);
  await shot(page, 'admin', info.project.name);
});
