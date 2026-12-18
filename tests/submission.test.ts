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
      'Why this track', 'Bonus prize', 'Bonus prize write-up', 'Forge experience', 'AI tools', 'Survey',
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
  });

  it('carries none of the forbidden words or placeholders', () => {
    expect(text).not.toMatch(/\bcompliant\b/i);
    for (const p of ['[PEMILIK TULIS]', 'TODO', 'TBD', 'lorem']) expect(text.toLowerCase()).not.toContain(p.toLowerCase());
    expect(text).not.toMatch(/—/);
  });
});
