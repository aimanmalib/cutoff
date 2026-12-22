import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// Submission text (PELAN J7, PRD §9): every Devpost field is one `##` section of docs/SUBMISSION.md. The limits are the form's,
// and the values that also live elsewhere (install link, App ID, video, AI line) must match their single source.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const text = read('docs/SUBMISSION.md');

function field(title: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trim() === `## ${title}`);
  if (start < 0) throw new Error(`no section «${title}»`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#{1,2} /.test(l));
  return rest.slice(0, end < 0 ? undefined : end).join('\n').trim();
}

const kit = JSON.parse(read('site/kit.config.json')) as { install: string; video: string };
const appId = read('manifest.yml').match(/id: ari:cloud:ecosystem::app\/([0-9a-f-]{36})/)![1]!;

describe('docs/SUBMISSION.md', () => {
  it('has every field of the form, in order', () => {
    const order = [
      'Project name', 'Elevator pitch', 'About the project', 'Built with', 'Try it out', 'Image gallery', 'Demo video', 'Submitter',
      'Start date', 'Installation link', 'Testing instructions', 'App ID', 'Main technology requirement', 'Category',
      'Why this track', 'Bonus prize', 'Bonus prize write-up', 'Forge experience', 'AI tools', 'Survey', 'Eligibility checkboxes',
    ];
    const found = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]!.trim());
    expect(found).toEqual(order);
    for (const f of order) expect(field(f).length, f).toBeGreaterThan(0);
  });

  it('keeps the form limits: name ≤ 60, pitch ≤ 200, at most 25 tags', () => {
    expect(field('Project name').length).toBeLessThanOrEqual(60);
    expect(field('Elevator pitch').length).toBeLessThanOrEqual(200);
    const tags = field('Built with').split(',').map((t) => t.trim());
    expect(tags.length).toBeLessThanOrEqual(25);
    for (const t of ['atlassian-forge', 'jira', 'rovo', 'teamwork-graph']) expect(tags).toContain(t);
  });

  it('uses the one install link, the App ID from the manifest and the site video', () => {
    expect(field('Installation link')).toBe(kit.install);
    expect(field('App ID')).toBe(appId);
    expect(field('Demo video')).toBe(kit.video);
  });

  it('puts the site requirements on the first line of the testing instructions', () => {
    expect(field('Testing instructions').split('\n')[0]).toMatch(/^Needs: a Jira Cloud site where you are a Jira admin\./);
  });

  it('names the category and one bonus prize from the rules', () => {
    expect(field('Category')).toBe('Apps for Specialized Industries');
    expect(['Best apps with Teamwork Graph integration', 'Best Agents - Rovo/Assignable agents']).toContain(field('Bonus prize'));
  });

  it('answers the AI field with the minimum true line and nothing else (RT-P12)', () => {
    const voice = (JSON.parse(read('video/JANA.json')) as { suara?: { penjana?: string } }).suara?.penjana;
    expect(field('AI tools')).toBe(voice ? 'Claude Code (code and tests). ElevenLabs (voice-over).' : 'Claude Code (code and tests).');
    const outside = text.replace(field('AI tools'), '').replace(/^## .+$/gm, '');
    expect(outside).not.toMatch(/Claude|ElevenLabs|\bAI\b|\bLLM\b/);
  });

  it('opens Inspiration with where the author lives and names the users, without the old «In most teams» line (N3)', () => {
    const about = field('About the project');
    const inspiration = about.slice(about.indexOf('### Inspiration'), about.indexOf('### What it does')).replace(/\s+/g, ' ');
    expect(inspiration).toMatch(/^### Inspiration I live in Malaysia\. /);
    expect(inspiration).toContain('Cutoff is for teams that already track each shipment as a Jira work item');
    expect(text.replace(/\s+/g, ' ')).not.toContain('In most teams');
  });

  it('ends the bonus write-up with what was checked on the production app (N3)', () => {
    const last = field('Bonus prize write-up').split(/\n\s*\n/).at(-1)!.replace(/\s+/g, ' ');
    expect(last).toMatch(/^Checked on the production app on 18 December 2026: /);
    expect(last).toContain('Rovo Search listed *Plot set Goldleaf Farmers Group* 18 minutes later');
    // VW2c (D156): the second site never listed it, so the steps a judge follows must not promise it on every site.
    const flat = (t: string) => t.replace(/\s+/g, ' ');
    expect(flat(read('docs/bukti/w2/search.txt'))).toContain('Not listed 5 h 25 min after Connect and 3 h 26 min after the documents were last sent.');
    for (const steps of [flat(field('Testing instructions')), flat(read('docs/JUDGES.md'))]) {
      expect(steps).toContain('on one of our two sites they appeared 18 minutes after Connect (18 December 2026)');
      expect(steps).toMatch(/has no \*Ask Rovo\* button.*still.*three hours after Cutoff sent (them|the six documents) \(22 December 2026\)/);
    }
    // The heading is what a judge plans by: it names the wait that was measured, and that it is not every site.
    expect(read('docs/JUDGES.md')).toMatch(/^## Optional: Teamwork Graph \(.*about 20 minutes on one of our two sites\)$/m);
  });

  // V3 (D141): since 19 December the platform answers the Related work read with «not implemented», so no text the judges read
  // may promise that list without saying so.
  it('says that the Related work read is not answered now, and promises it nowhere (V3)', () => {
    const flat = (t: string) => t.replace(/\s+/g, ' ');
    const said = 'Since 19 December 2026 Teamwork Graph has answered that read with "not implemented" on our production site';
    expect(flat(field('About the project'))).toContain(said);
    expect(flat(field('Bonus prize write-up'))).toContain(said);
    // V11 (D150): the second read is named with where it was measured, and the measurement is in the repo.
    for (const f of ['About the project', 'Bonus prize write-up']) expect(flat(field(f))).toContain('so the panel now asks `jiraSpaceWorkItems` too. On 22 December that listed the same three in production.');
    // VW2b (D153): «in production» rests on the text the production panel showed, saved word for word.
    const panel = flat(read('docs/bukti/w2/production-panel.txt'));
    expect(panel).toContain('Production app, commit 9118ea2');
    for (const key of ['CUT-8', 'CUT-7', 'CUT-6']) expect(panel).toMatch(new RegExp(`${key} [^.]*? To Do`));
    expect(panel).toContain('Their status comes from the Teamwork Graph list of this project.');
    for (const page of ['docs/SUBMISSION.md', 'docs/JUDGES.md']) {
      expect(flat(read(page)), page).not.toMatch(/\*Related work\*[^.]*needs no wait|come back through the graph/);
    }
  });

  // V17 (D142): the judges' guide quotes the app, so a renamed label or button goes red here.
  it('quotes the panel and the check result in the judges\' guide exactly as the app shows them (V17)', () => {
    const en = JSON.parse(read('locales/en.json')) as {
      panel: { actor: { compliance: string }; evidence: { open: string } };
      checks: { G13: { noPeriod: { reason: string } } };
      page: { file: { example: string }; summary: { file: string } };
    };
    const guide = read('docs/JUDGES.md').replace(/\s+/g, ' ');
    const step = (n: number) => guide.slice(guide.indexOf(` ${n}. **`), guide.indexOf(n === 6 ? 'Sample plots are' : ` ${n + 1}. **`));
    expect(step(4)).toContain(`the panel says «${en.panel.actor.compliance}» and offers **${en.panel.evidence.open}**`);
    expect(step(4)).not.toContain('named reviewer');
    expect(step(6)).toContain(`*${en.page.file.example}* does not fill in production dates, so *${en.page.summary.file}* also says`);
    expect(step(6)).toContain(`«${en.checks.G13.noPeriod.reason}»`);
  });

  // JG7c: the form has no write-up field, so About carries the bonus write-up (moved word for word, the original section stays
  // for the sheet) and a map from each official criterion to evidence that already exists.
  it('carries the bonus write-up and the criteria map at the end of About, within 1500 words (JG7c)', () => {
    const about = field('About the project');
    const subs = [...about.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    expect(subs.slice(-2)).toEqual([field('Bonus prize'), 'For judges: criteria and evidence']);
    const bonus = about.slice(about.indexOf(`### ${field('Bonus prize')}`), about.indexOf('### For judges')).split('\n').slice(1);
    expect(bonus.join('\n').trim()).toBe(field('Bonus prize write-up'));
    const map = about.slice(about.indexOf('### For judges')).split('\n').filter((l) => l.startsWith('- '));
    const criteria = ['Technological Implementation', 'Design', 'Potential Impact', 'Innovation/Idea', 'Presentation'];
    expect(map.map((l) => l.match(/^- \*\*(.+?):\*\*/)?.[1])).toEqual(criteria);
    const block = about.slice(about.indexOf('### For judges')).split(/\n(?=- )/).slice(1);
    for (const b of block) expect(b, b).toMatch(/https:\/\/|gallery image|demo video/);
    // the same count semak_hantar makes: markup [#*`] removed, then split on white space
    expect(about.replace(/[#*`]/g, '').split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(1500);
  });

  // The claim rests on one dated search. A later search that finds a listing makes the sentence false, so it must go red here.
  it('claims no Marketplace listing only while the saved search found none, on the date it was made (VW5)', () => {
    const found = read('docs/bukti/w5/kiraan.txt');
    const iso = found.match(/^Read at: (\d{4}-\d{2}-\d{2}) /m)![1]!;
    const day = (locale: string) =>
      new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    expect(found).toMatch(/^Listings with either word in the name or tagline: 0$/m);
    for (const word of ['EUDR', 'deforestation']) {
      expect((JSON.parse(read(`docs/bukti/w5/api-${word}.json`)) as { count: number }).count, word).toBe(0);
    }
    const flat = (s: string) => s.replace(/\s+/g, ' ');
    const en =
      `On ${day('en-GB')} we searched the Atlassian Marketplace for "EUDR" and "deforestation": ` +
      'no listing had either word in its name or tagline.';
    const about = field('About the project');
    expect(flat(about.slice(about.indexOf('- **Innovation/Idea:**'), about.indexOf('- **Presentation:**')))).toContain(en);
    expect(read('README.md').split('\n').find((l) => l.startsWith('| Innovation/Idea |'))).toContain(en);
    expect(flat(read('README.ms.md'))).toContain(
      `Pada ${day('ms-MY')} kami mencari "EUDR" dan "deforestation" di Atlassian Marketplace: ` +
        'tiada penyenaraian membawa mana-mana kata itu dalam nama atau tagline.',
    );
  });

  it('ticks the three eligibility boxes and the terms box with the form wording (JG3, PRD §9)', () => {
    const boxes = field('Eligibility checkboxes').split('\n').filter((l) => l.startsWith('- ['));
    expect(boxes).toHaveLength(4);
    for (const b of boxes) expect(b.startsWith('- [x] '), b).toBe(true);
    const say = boxes.map((b) => b.slice(6));
    expect(say[0]).toMatch(/^I, and, if applicable, all of my teammates, are at least the age of majority where I reside/);
    expect(say[1]).toMatch(/are from an eligible jurisdiction to compete\.$/);
    expect(say[2]).toMatch(/are not employees, representatives nor agents of the Promotion Entities of this hackathon/);
    expect(say[3]).toMatch(/have read and agree to be bound by the Official Rules and the Devpost Terms of Service\.$/);
  });

  it('sends every field to the form sheet: scripts/hantar-teks.py lists the same headings in the same order (JG3)', () => {
    const items = [...read('scripts/hantar-teks.py').matchAll(/\{"bahagian": "## ([^"]+)"([^}]*)\}/g)];
    const sheet = items.map((m) => m[1]);
    // semak_hantar fails an item without a limit
    for (const m of items) expect(m[2], m[1]).toMatch(/"had_(aksara|patah)": \d+/);
    expect(sheet).toEqual([...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]!.trim()));
  });

  it('carries none of the forbidden words or placeholders', () => {
    expect(text).not.toMatch(/\bcompliant\b/i);
    for (const p of ['[PEMILIK TULIS]', 'TODO', 'TBD', 'lorem']) expect(text.toLowerCase()).not.toContain(p.toLowerCase());
    expect(text).not.toMatch(/—/);
  });
});
