// Who acted, as the panel history, evidence list and admin activity show it (static/shared/src/who.ts).
import { describe, expect, it } from 'vitest';
import { whoLabel } from '../../static/shared/src/who.js';
import { displayNames } from '../../src/jira.js';

const t = { you: 'you', unknown: 'an unknown user' };

describe('whoLabel', () => {
  it('says you for the viewer, the display name for others, the id when Jira gave no name', () => {
    const names = { 'acc-2': 'Siti Aminah' };
    expect(whoLabel('acc-1', names, 'acc-1', t)).toBe('you');
    expect(whoLabel('acc-2', names, 'acc-1', t)).toBe('Siti Aminah');
    expect(whoLabel('acc-3', names, 'acc-1', t)).toBe('acc-3');
    expect(whoLabel(null, names, 'acc-1', t)).toBe('an unknown user');
  });
});

describe('displayNames', () => {
  it('asks the bulk user endpoint once and maps account ids to display names', async () => {
    const paths: string[] = [];
    const names = await displayNames(async (path) => {
      paths.push(path);
      return { ok: true, status: 200, json: async () => ({ values: [{ accountId: 'a:1', displayName: 'Ana' }, { accountId: 'b' }] }) };
    }, ['a:1', 'b']);
    expect(paths).toEqual(['/rest/api/3/user/bulk?accountId=a%3A1&accountId=b&maxResults=2']);
    expect(names).toEqual({ 'a:1': 'Ana' });
    expect(await displayNames(async () => ({ ok: false, status: 403, json: async () => ({}) }), []).then((n) => n)).toEqual({});
    await expect(displayNames(async () => ({ ok: false, status: 403, json: async () => ({}) }), ['x'])).rejects.toThrow('403');
  });
});
