// The offline manifest check once demanded index.html in every resource, so the Rovo prompt resource
// (static/agent, prompt.txt only) turned the CI gate red. These tests pin which file each resource must hold.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { resourceFiles } from '../scripts/fail-sumber.mjs';

describe('manifest resource files', () => {
  it('a prompt resource needs its referenced file, not index.html', () => {
    const text = 'prompt: resource:agent;prompt.txt\nresources:\n  - key: agent\n    path: static/agent\n';
    expect(resourceFiles(text, 'agent')).toEqual(['prompt.txt']);
  });
  it('a Custom UI resource needs a built index.html', () => {
    expect(resourceFiles('      resource: page\n', 'page')).toEqual(['index.html']);
  });
  it('a Custom UI resource also needs the icons it is referenced for', () => {
    const text = '      resource: page\n      icon: resource:page;icon.svg\n';
    expect(resourceFiles(text, 'page')).toEqual(['index.html', 'icon.svg']);
  });
  it('a key that is a prefix of another does not borrow its files', () => {
    expect(resourceFiles('prompt: resource:agent2;p.txt\n', 'agent')).toEqual(['index.html']);
  });
  it('the real manifest: agent resolves to its prompt file, every Custom UI resource needs index.html', async () => {
    const text = await readFile(new URL('../manifest.yml', import.meta.url), 'utf8');
    const manifest = YAML.parse(text) as { resources: { key: string }[] };
    for (const res of manifest.resources) {
      const files = resourceFiles(text, res.key);
      if (res.key === 'agent') expect(files).toEqual(['prompt.txt']);
      else expect(files[0]).toBe('index.html');
    }
  });
});
