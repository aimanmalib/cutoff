// Applies src/storage/schema.ts through the single migrationRunner the app owns (Forge SQL tutorial: one invocation per app).
import type { Migration } from './schema.js';

export interface RunnerLike {
  enqueue(name: string, statement: string): RunnerLike;
  run(): Promise<string[]>;
  list(): Promise<{ name: string; migratedAt: Date }[]>;
}

export interface MigrateResult {
  applied: string[];
  known: { name: string; migratedAt: string }[];
  ms: number;
}

export async function migrate(runner: RunnerLike, migrations: readonly Migration[], now: () => number = Date.now): Promise<MigrateResult> {
  const t0 = now();
  let queued = runner;
  for (const m of migrations) queued = queued.enqueue(m.name, m.ddl);
  const applied = await queued.run();
  const known = (await runner.list()).map((v) => ({ name: v.name, migratedAt: new Date(v.migratedAt).toISOString() }));
  return { applied, known, ms: now() - t0 };
}

/**
 * Schema guard for every function that touches SQL (D33). A minor `forge deploy` updates installations without an
 * `avi:forge:upgraded:app` event (measured C5h), so new migrations would otherwise wait for the next major upgrade.
 * Runs the idempotent runner once per warm function instance; a failure is not remembered, the next call retries.
 */
export function schemaGuard(runner: RunnerLike, migrations: readonly Migration[]): () => Promise<MigrateResult> {
  let pending: Promise<MigrateResult> | null = null;
  return () => {
    pending ??= migrate(runner, migrations).catch((err: unknown) => {
      pending = null;
      throw err;
    });
    return pending;
  };
}
