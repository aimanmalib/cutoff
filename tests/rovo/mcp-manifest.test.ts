// R3 (PRD §4.3 d, D58): the Forge-hosted MCP server exposes only existing, read-only actions that the agent also uses,
// and the app declares the app.rovo block the rovo:mcp module requires.
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';

type Action = { key: string; actionVerb: string; function: string };
type Manifest = {
  app: { rovo?: { tag?: string; description?: string; keywords?: string[] } };
  modules: {
    'rovo:mcp'?: { key: string; name: string; tools: string[] }[];
    'rovo:agent': { key: string; actions: string[] }[];
    action: Action[];
  };
};
const load = async () => YAML.parse(await readFile(new URL('../../manifest.yml', import.meta.url), 'utf8')) as Manifest;

describe('rovo:mcp server', () => {
  it('is one server whose tools are declared actions', async () => {
    const m = await load();
    const servers = m.modules['rovo:mcp'] ?? [];
    expect(servers).toHaveLength(1);
    const server = servers[0]!;
    expect(server.name.length).toBeLessThanOrEqual(30);
    const actions = new Map(m.modules.action.map((a) => [a.key, a]));
    expect(server.tools.length).toBeGreaterThan(0);
    for (const tool of server.tools) expect(actions.has(tool), tool).toBe(true);
    expect(new Set(server.tools).size).toBe(server.tools.length);
  });

  it('exposes read actions only; the writing action stays behind the agent confirmation', async () => {
    const m = await load();
    const actions = new Map(m.modules.action.map((a) => [a.key, a]));
    const tools = m.modules['rovo:mcp']![0]!.tools;
    for (const tool of tools) expect(actions.get(tool)!.actionVerb, tool).toBe('GET');
    const writers = m.modules.action.filter((a) => a.actionVerb !== 'GET').map((a) => a.key);
    expect(writers.length).toBeGreaterThan(0);
    for (const w of writers) expect(tools).not.toContain(w);
  });

  it('every tool is also an agent action, so both surfaces answer from the same handler', async () => {
    const m = await load();
    const agentActions = new Set(m.modules['rovo:agent'].flatMap((a) => a.actions));
    for (const tool of m.modules['rovo:mcp']![0]!.tools) expect(agentActions.has(tool), tool).toBe(true);
  });

  it('declares app.rovo (tag, description, keywords) required by rovo:mcp', async () => {
    const { app } = await load();
    expect(app.rovo?.tag).toBeTruthy();
    expect(app.rovo?.description).toBeTruthy();
    expect(app.rovo?.keywords?.length).toBeGreaterThan(0);
    expect(JSON.stringify(app.rovo)).not.toMatch(/complian/i);
  });
});

describe('app.rovo limits measured by forge lint (CLI 16.1.0)', () => {
  it('tag is lowercase kebab, description at most 100 characters', async () => {
    const { app } = await load();
    expect(app.rovo!.tag).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(app.rovo!.description!.length).toBeLessThanOrEqual(100);
  });
});
