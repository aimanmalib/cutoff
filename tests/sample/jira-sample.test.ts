// src/jira-sample.ts readIssues over a stand-in REST: Jira answers 404 to issue/bulkfetch for a moment after a project
// is restored from the trash (measured live, docs/bukti/h5/gagal-sebelum-baiki-1.txt). Load → Remove → Load must not fail on it.
import { describe, expect, it } from 'vitest';
import sampleConfig from '../../config/sample.json' with { type: 'json' };
import { sampleJira } from '../../src/jira-sample.js';

const found = { issues: [{ id: '10053', key: 'CUH-1', fields: { summary: 'Soya beans, 240 t · NW-26-101', project: { id: '10040' } } }], issueErrors: [] };
const notYet = { errorMessages: ['Issue does not exist or you do not have permission to see it.'], errors: {} };

function site(statuses: number[]) {
  const calls: string[] = [];
  const waits: number[] = [];
  const request = async (path: string) => {
    calls.push(path);
    const status = statuses[Math.min(calls.length - 1, statuses.length - 1)]!;
    return new Response(JSON.stringify(status === 200 ? found : notYet), { status });
  };
  const sleep = async (ms: number) => void waits.push(ms);
  return { calls, waits, jira: (attempts: number) => sampleJira(request, () => 'acc-1', { attempts, delayMs: 400 }, sleep) };
}

describe('sampleJira.readIssues after a project restore', () => {
  it('reads again while Jira still answers 404, and returns the work items', async () => {
    const s = site([404, 404, 200]);
    const issues = await s.jira(6).readIssues(['CUH-1']);
    expect(issues).toEqual([{ id: '10053', key: 'CUH-1', projectId: '10040', summary: 'Soya beans, 240 t · NW-26-101' }]);
    expect(s.calls).toHaveLength(3);
    expect(s.waits).toEqual([400, 400]);
  });

  it('gives up after the configured attempts', async () => {
    const s = site([404]);
    await expect(s.jira(3).readIssues(['CUH-1'])).rejects.toThrow('work items: HTTP 404');
    expect(s.calls).toHaveLength(3);
  });

  it('does not retry other failures', async () => {
    const s = site([500, 200]);
    await expect(s.jira(6).readIssues(['CUH-1'])).rejects.toThrow('HTTP 500');
    expect(s.calls).toHaveLength(1);
  });

  it('the app waits at least one retry, for a bounded time well inside a Forge invocation', () => {
    const { attempts, delayMs } = sampleConfig.readRetry;
    expect(attempts).toBeGreaterThan(1);
    expect((attempts - 1) * delayMs).toBeLessThan(5000);
  });
});
