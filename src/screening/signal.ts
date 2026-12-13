// The screening signal of one plot from its pixel count. Pure, no Node or Forge import: the demo site bundles it too.
export const SIGNALS = ['forest', 'edge', 'none', 'unavailable'] as const;
export type Signal = (typeof SIGNALS)[number];

export function signalFor(forestPixels: number, pixelsInside: number, evidenceSharePct: number): Signal {
  if (forestPixels <= 0 || pixelsInside <= 0) return 'none';
  return (forestPixels / pixelsInside) * 100 >= evidenceSharePct ? 'forest' : 'edge';
}
