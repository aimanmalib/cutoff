"use client";

import { useMemo } from "react";
import type { Area, Kit } from "@/lib/engine";
import { useTryData } from "./data";

const PAD = 0.45; // share of the plot's size shown around it

type Box = { c0: number; r0: number; w: number; h: number };

/** Lat/lon → pixel of the recorded window (x right, y down). */
function toPx(kit: Kit, lon: number, lat: number): [number, number] {
  const { bbox, size } = kit.tile;
  return [((lon - bbox.minLon) / (bbox.maxLon - bbox.minLon)) * size, ((bbox.maxLat - lat) / (bbox.maxLat - bbox.minLat)) * size];
}

function frame(kit: Kit, area: Area, pxPerM: number): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const take = ([x, y]: [number, number]) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  };
  for (const poly of area.polygons) for (const ring of poly) for (const [lon, lat] of ring) take(toPx(kit, lon, lat));
  for (const c of area.circles) {
    const [x, y] = toPx(kit, c.lon, c.lat);
    const r = c.radiusM * pxPerM;
    take([x - r, y - r]); take([x + r, y + r]);
  }
  const side = Math.max(x1 - x0, y1 - y0, 8) * (1 + 2 * PAD);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const c0 = Math.max(0, Math.floor(cx - side / 2)), r0 = Math.max(0, Math.floor(cy - side / 2));
  const w = Math.min(kit.tile.size - c0, Math.ceil(side)), h = Math.min(kit.tile.size - r0, Math.ceil(side));
  return { c0, r0, w, h };
}

/** Pixel centre inside the area (even-odd for polygons, distance for circles): the rule the count itself uses. */
function insideTest(kit: Kit, area: Area, pxPerM: number) {
  const rings = area.polygons.flatMap((poly) => poly.map((ring) => ring.map(([lon, lat]) => toPx(kit, lon, lat))));
  const circles = area.circles.map((c) => ({ at: toPx(kit, c.lon, c.lat), r: c.radiusM * pxPerM }));
  return (x: number, y: number) => {
    let hit = false;
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i]!, [xj, yj] = ring[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
    return hit || circles.some((c) => Math.hypot(x - c.at[0], y - c.at[1]) <= c.r);
  };
}

/**
 * One plot on the recorded 2020 forest window, in real 10 m pixels: forest around the plot muted, pixels inside the
 * plot at full strength (forest) or as faint ink (cleared land), lighting up row by row once. The outline is ink.
 */
export function PlotMap({ kit, area, label }: { kit: Kit; area: Area; label: string }) {
  const { forestRgba, metresPerDegree } = useTryData();
  const [fr, fg, fb] = forestRgba;
  // The one place the forest colour appears: the JRC layer's own colour (config/rules.json screening.forestRgba), data only.
  const forestColour = `rgb(${fr},${fg},${fb})`;
  const drawn = useMemo(() => {
    const pxPerM = kit.tile.size / ((kit.tile.bbox.maxLat - kit.tile.bbox.minLat) * metresPerDegree);
    const box = frame(kit, area, pxPerM);
    const inside = insideTest(kit, area, pxPerM);
    const around: string[] = [];
    const rows: { y: number; cells: { x: number; forest: boolean }[] }[] = [];
    for (let r = 0; r < box.h; r++) {
      const cells: { x: number; forest: boolean }[] = [];
      for (let c = 0; c < box.w; c++) {
        const forest = kit.isForest(box.c0 + c, box.r0 + r);
        if (inside(box.c0 + c + 0.5, box.r0 + r + 0.5)) cells.push({ x: c, forest });
        else if (forest) around.push(`M${c} ${r}h1v1h-1z`);
      }
      if (cells.length) rows.push({ y: r, cells });
    }
    const shift = ([x, y]: [number, number]) => `${(x - box.c0).toFixed(2)},${(y - box.r0).toFixed(2)}`;
    const outlines = area.polygons.flatMap((poly) => poly.map((ring) => ring.map(([lon, lat]) => shift(toPx(kit, lon, lat))).join(" ")));
    const circles = area.circles.map((c) => {
      const [x, y] = toPx(kit, c.lon, c.lat);
      return { x: x - box.c0, y: y - box.r0, r: c.radiusM * pxPerM };
    });
    return { box, around: around.join(""), rows, outlines, circles };
  }, [kit, area, metresPerDegree]);
  const { box } = drawn;
  const step = drawn.rows.length > 1 ? 900 / drawn.rows.length : 0;

  return (
    <svg viewBox={`0 0 ${box.w} ${box.h}`} role="img" aria-label={label} className="block aspect-square w-full rounded-lg border bg-background" shapeRendering="crispEdges">
      <path d={drawn.around} fill={forestColour} fillOpacity={0.34} />
      {drawn.rows.map((row, k) => (
        <g key={row.y} className="px-row" style={{ animationDelay: `${Math.round(k * step)}ms` }}>
          {row.cells.map((cell) => (
            <rect key={cell.x} x={cell.x} y={row.y} width={1} height={1} fill={cell.forest ? forestColour : "currentColor"} fillOpacity={cell.forest ? 1 : 0.1} />
          ))}
        </g>
      ))}
      <g fill="none" stroke="currentColor" strokeWidth={Math.max(box.w / 160, 0.25)} strokeLinejoin="round" shapeRendering="geometricPrecision">
        {drawn.outlines.map((points, i) => (
          <polygon key={i} points={points} />
        ))}
        {drawn.circles.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={c.r} strokeDasharray={`${c.r / 6} ${c.r / 10}`} />
        ))}
      </g>
    </svg>
  );
}

/** Side of the outline's own drawing, in its units. WebKit draws nothing in a viewBox measured in raw degrees (about 0.003 wide). */
const SHAPE_SIDE = 100;

/** Outline only, for a plot the recorded window does not cover (or whose geometry is blocked). */
export function PlotShape({ points, label }: { points: [number, number][][]; label: string }) {
  const all = points.flat();
  if (all.length === 0) return null;
  const xs = all.map((p) => p[0]), ys = all.map((p) => -p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const extent = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  const span = extent || 1;
  const pad = extent ? span * PAD : span / 2; // a single point has no size: it sits in the middle
  const scale = SHAPE_SIDE / (extent + 2 * pad);
  const at = ([lon, lat]: [number, number]) => [(lon - x0 + pad) * scale, (-lat - y0 + pad) * scale] as const;
  const dot = all.length === 1 ? at(all[0]!) : null;
  return (
    <svg viewBox={`0 0 ${SHAPE_SIDE} ${SHAPE_SIDE}`} role="img" aria-label={label} className="block aspect-square w-full rounded-lg border bg-secondary">
      {points.map((ring, i) => (
        <polyline
          key={i}
          points={ring.map((p) => at(p).map((v) => v.toFixed(2)).join(",")).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={SHAPE_SIDE / 120}
          strokeLinejoin="round"
        />
      ))}
      {dot && <circle cx={dot[0]} cy={dot[1]} r={SHAPE_SIDE / 30} fill="currentColor" />}
    </svg>
  );
}
