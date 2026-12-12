// Development-only storage spike (docs/P0.md §4): migrate, write one audit row, read it back, count every table.
import { migrate, type MigrateResult, type RunnerLike } from './migrate.js';
import { MIGRATIONS, tableNames } from './schema.js';

export interface SqlLike {
  prepare<T>(query: string): { bindParams(...args: unknown[]): { execute(): Promise<{ rows: T[] }> } };
}

export interface SqlProbeResult {
  ok: boolean;
  migrate?: MigrateResult;
  insertMs?: number;
  selectMs?: number;
  readBack?: string | null;
  tables?: Record<string, number>;
  error?: string;
}

export async function sqlProbe(sql: SqlLike, runner: RunnerLike, marker: string, now: () => number = Date.now): Promise<SqlProbeResult> {
  try {
    const migrated = await migrate(runner, MIGRATIONS, now);
    const t0 = now();
    await sql.prepare('INSERT INTO audit_log (action, subject) VALUES (?, ?)').bindParams('p0.sql-probe', marker).execute();
    const t1 = now();
    const back = await sql
      .prepare<{ subject: string }>('SELECT subject FROM audit_log WHERE action = ? AND subject = ? LIMIT 1')
      .bindParams('p0.sql-probe', marker)
      .execute();
    const t2 = now();
    const tables: Record<string, number> = {};
    for (const t of tableNames()) {
      const r = await sql.prepare<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`).bindParams().execute();
      tables[t] = Number(r.rows[0]?.n ?? -1);
    }
    return { ok: back.rows[0]?.subject === marker, migrate: migrated, insertMs: t1 - t0, selectMs: t2 - t1, readBack: back.rows[0]?.subject ?? null, tables };
  } catch (err) {
    const e = err as { message?: string; code?: string; debug?: unknown };
    return { ok: false, error: JSON.stringify({ message: e.message ?? String(err), code: e.code, debug: e.debug }) };
  }
}
