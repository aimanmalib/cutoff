import { describe, expect, it } from 'vitest';
import { MIGRATIONS, tableNames } from '../src/storage/schema.js';
import { migrate, schemaGuard, type RunnerLike } from '../src/storage/migrate.js';
import { sqlProbe, type SqlLike } from '../src/storage/probe.js';

class FakeRunner implements RunnerLike {
  queued: string[] = [];
  done: string[] = [];
  // Same as @forge/sql MigrationRunner: enqueue skips a name already queued; the queue is never cleared.
  enqueue(name: string, _statement?: string): RunnerLike {
    if (!this.queued.includes(name)) this.queued.push(name);
    return this;
  }
  async run(): Promise<string[]> {
    const fresh = this.queued.filter((n) => !this.done.includes(n));
    this.done.push(...fresh);
    return fresh;
  }
  async list() {
    return this.done.map((name) => ({ name, migratedAt: new Date(0) }));
  }
}

function fakeSql(failOn?: string): SqlLike & { seen: string[] } {
  const audit: string[] = [];
  const seen: string[] = [];
  return {
    seen,
    prepare<T>(query: string) {
      return {
        bindParams: (...args: unknown[]) => ({
          execute: async () => {
            seen.push(query);
            if (failOn && query.includes(failOn)) throw Object.assign(new Error('boom'), { code: 'SQL_EXECUTION_ERROR' });
            if (query.startsWith('INSERT INTO audit_log')) audit.push(String(args[1]));
            if (query.startsWith('SELECT subject')) return { rows: audit.filter((s) => s === args[1]).map((subject) => ({ subject })) as T[] };
            if (query.startsWith('SELECT COUNT')) return { rows: [{ n: query.includes('audit_log') ? audit.length : 0 }] as T[] };
            return { rows: [] as T[] };
          },
        }),
      };
    },
  };
}

describe('Forge SQL schema (PRD §5.2)', () => {
  it('has unique, ordered vNNN_ migration names', () => {
    const names = MIGRATIONS.map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    names.forEach((n, i) => expect(n).toMatch(new RegExp(`^v${String(i + 1).padStart(3, '0')}_[a-z_]+$`)));
  });

  it('keeps to the Forge SQL rules: idempotent, one statement, no foreign keys, no JSON columns', () => {
    for (const m of MIGRATIONS) {
      expect(m.ddl).toMatch(/^CREATE TABLE IF NOT EXISTS \w+ \(/);
      expect(m.ddl).not.toMatch(/;/);
      expect(m.ddl).not.toMatch(/FOREIGN KEY|REFERENCES/i);
      expect(m.ddl).not.toMatch(/\bJSON\b/);
    }
  });

  it('creates one table per PRD §5.2 entity', () => {
    expect(tableNames()).toEqual(['supplier', 'plot_set', 'plot', 'shipment_link', 'evidence', 'audit_log', 'screening_cache', 'plot_set_file', 'setting']);
  });
});

describe('migrate', () => {
  it('applies every migration once and is a no-op on the second run', async () => {
    const runner = new FakeRunner();
    const first = await migrate(runner, MIGRATIONS);
    expect(first.applied).toEqual(MIGRATIONS.map((m) => m.name));
    const second = await migrate(runner, MIGRATIONS);
    expect(second.applied).toEqual([]);
    expect(second.known.map((k) => k.name)).toEqual(MIGRATIONS.map((m) => m.name));
  });
});

describe('schemaGuard', () => {
  it('applies a migration added after install (no upgrade event) before the first SQL use, once per instance', async () => {
    const runner = new FakeRunner();
    await migrate(runner, MIGRATIONS.slice(0, -1));
    let runs = 0;
    const counting: RunnerLike = { enqueue: (n, d) => (runner.enqueue(n, d), counting), run: () => (runs++, runner.run()), list: () => runner.list() };
    const ensure = schemaGuard(counting, MIGRATIONS);
    const first = await ensure();
    await ensure();
    expect(first.applied).toEqual([MIGRATIONS.at(-1)!.name]);
    expect(runs).toBe(1);
  });

  it('retries after a failed run instead of remembering the failure', async () => {
    const runner = new FakeRunner();
    let fail = true;
    const flaky: RunnerLike = {
      enqueue: (n, d) => (runner.enqueue(n, d), flaky),
      run: () => (fail ? Promise.reject(new Error('sql down')) : runner.run()),
      list: () => runner.list(),
    };
    const ensure = schemaGuard(flaky, MIGRATIONS);
    await expect(ensure()).rejects.toThrow('sql down');
    fail = false;
    expect((await ensure()).applied).toEqual(MIGRATIONS.map((m) => m.name));
  });
});

describe('sqlProbe', () => {
  it('writes one audit row and reads the same marker back', async () => {
    const sql = fakeSql();
    const res = await sqlProbe(sql, new FakeRunner(), 'probe-1');
    expect(res.ok).toBe(true);
    expect(res.readBack).toBe('probe-1');
    expect(res.tables?.audit_log).toBe(1);
    expect(Object.keys(res.tables ?? {})).toEqual(tableNames());
  });

  it('reports a SQL failure instead of throwing', async () => {
    const res = await sqlProbe(fakeSql('INSERT'), new FakeRunner(), 'probe-2');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('SQL_EXECUTION_ERROR');
  });
});

describe('config/rules.json transport block (docs/P0.md §5)', () => {
  it('keeps one plot chunk under the front-end invoke limit and one SQL request', async () => {
    const { default: rules } = await import('../config/rules.json', { with: { type: 'json' } });
    const t = rules.transport;
    expect(t.chunkMaxBytes).toBeGreaterThan(0);
    expect(t.chunkMaxBytes).toBeLessThan(t.frontEndInvokeMaxBytes);
    expect(t.chunkMaxBytes).toBeLessThan(t.sqlRequestMaxBytes);
  });
});
