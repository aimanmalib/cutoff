// Offer behind check G8: one GeoJSON file per country of production, features unchanged, in their original order.
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Splits a FeatureCollection by the `countryProperty` of each feature (upper-cased). Features without one go to
 * `fallbackCountry`, or to the key '' when none is given. Returns null when the input is not a FeatureCollection.
 */
export function splitByCountry(
  root: unknown,
  countryProperty: string,
  fallbackCountry = '',
): Map<string, { type: 'FeatureCollection'; features: unknown[] }> | null {
  if (!isObject(root) || root.type !== 'FeatureCollection' || !Array.isArray(root.features)) return null;
  const out = new Map<string, { type: 'FeatureCollection'; features: unknown[] }>();
  for (const f of root.features) {
    const props = isObject(f) && isObject(f.properties) ? f.properties : {};
    const own = props[countryProperty];
    const key = typeof own === 'string' && own.trim() !== '' ? own.trim().toUpperCase() : fallbackCountry.toUpperCase();
    const bucket = out.get(key) ?? { type: 'FeatureCollection' as const, features: [] };
    bucket.features.push(f);
    out.set(key, bucket);
  }
  return out;
}
