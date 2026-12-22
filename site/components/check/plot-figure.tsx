"use client";

import { useT } from "@/components/kit/providers";
import type { Kit, Screening } from "@/lib/engine";
import { PlotMap, PlotShape } from "./plot-map";

/** A forest share in per cent; one decimal below 1 %. */
export const pct = (share: number) => (share * 100 < 1 && share > 0 ? (Math.round(share * 1000) / 10).toString() : Math.round(share * 100).toString());

/** Raw outlines from the pasted text, for plots the map cannot draw (blocked geometry or outside the window). */
function outlinesOf(text: string): [number, number][][][] {
  try {
    const json = JSON.parse(text);
    const features = json.type === "FeatureCollection" ? json.features : json.type === "Feature" ? [json] : [{ geometry: json }];
    return features.map((f: { geometry?: { type?: string; coordinates?: unknown } }) => {
      const g = f.geometry ?? {};
      const c = g.coordinates as never;
      if (g.type === "Point") return [[c]];
      if (g.type === "MultiPoint" || g.type === "LineString") return [c];
      if (g.type === "Polygon") return c;
      if (g.type === "MultiPolygon") return (c as [number, number][][][]).flat();
      return [];
    });
  } catch {
    return [];
  }
}

/** One plot as a picture: on the 2020 forest map when it was screened, its outline alone when it was not. */
export function PlotFigure({ kit, screened, index, plotLabel, text }: { kit: Kit; screened: Screening | null; index: number; plotLabel: string; text: string }) {
  const { t } = useT();
  if (screened) return <PlotMap kit={kit} area={screened.area} label={t("check.mapLabel", { label: plotLabel })} />;
  return <PlotShape points={outlinesOf(text)[index] ?? []} label={t("check.shapeLabel", { label: plotLabel })} />;
}
