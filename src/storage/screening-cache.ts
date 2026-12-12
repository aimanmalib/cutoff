// Forge SQL-backed cache for forest screening results, keyed by the screened-area fingerprint (src/screening/screen.ts).
import type { ScreeningCache, ScreeningResult } from '../screening/screen.js';
import type { SqlLike } from './probe.js';

export function sqlScreeningCache(sql: SqlLike): ScreeningCache {
  return {
    async get(fingerprint) {
      const { rows } = await sql
        .prepare<{ result: string }>('SELECT result FROM screening_cache WHERE fingerprint = ?')
        .bindParams(fingerprint)
        .execute();
      const text = rows[0]?.result;
      if (!text) return null;
      try {
        return JSON.parse(text) as ScreeningResult;
      } catch {
        return null;
      }
    },
    async put(fingerprint, result) {
      const text = JSON.stringify(result);
      await sql
        .prepare('INSERT INTO screening_cache (fingerprint, layer, result) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE result = ?')
        .bindParams(fingerprint, result.layer, text, text)
        .execute();
    },
  };
}

/** In-process cache, for tests and for one resolver invocation. */
export function memoryScreeningCache(): ScreeningCache & { size(): number } {
  const map = new Map<string, ScreeningResult>();
  return {
    get: async (fp) => map.get(fp) ?? null,
    put: async (fp, r) => void map.set(fp, r),
    size: () => map.size,
  };
}
