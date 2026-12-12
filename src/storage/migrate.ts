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
