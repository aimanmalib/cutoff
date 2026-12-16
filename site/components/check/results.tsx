"use client";

import { useT } from "@/components/kit/providers";
import { Stamp } from "@/components/kit/stamp";
import type { CheckResult, Kit, Reason, Result } from "@/lib/engine";
import { useTryData } from "./data";
import { VerdictMark } from "./verdict-mark";
import { PlotMap, PlotShape } from "./plot-map";
import { checkTitle, citeDoc, citeShort, reasonText } from "./texts";

const pct = (share: number) => (share * 100 < 1 && share > 0 ? (Math.round(share * 1000) / 10).toString() : Math.round(share * 100).toString());

/** Raw outlines from the pasted text, for plots the map cannot draw (blocked geometry or outside the window). */
export function outlinesOf(text: string): [number, number][][][] {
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

function resultFor(result: Result, r: Reason): CheckResult | undefined {
  const pool = r.plotIndex === undefined ? result.report.file : result.report.plots.find((p) => p.index === r.plotIndex)?.results ?? [];
  return pool.find((x) => x.check === r.check && x.reason === r.reason);
}

function ReasonRow({ result, reason }: { result: Result; reason: Reason }) {
  const { t } = useT();
  const { texts, documents } = useTryData();
  const said = reasonText(texts, reason);
  const source = reason.code === "check" ? resultFor(result, reason) : undefined;
  return (
    <li className="border-t py-4" data-reason={reason.code} data-check={reason.check}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          {reason.plotLabel && <span className="font-mono text-sm">{reason.plotLabel}</span>}
          <span className="font-semibold">
            {reason.check ? `${reason.check} ${checkTitle(texts, reason.check)}` : texts.decision[reason.outcome]}
          </span>
        </p>
        <span className="text-sm font-semibold">{texts.actor[reason.actor]}</span>
      </div>
      <p className="mt-1 max-w-prose">{said.text ?? t("check.outsideWindow")}</p>
      {said.fix && (
        <p className="mt-1 max-w-prose text-muted-foreground">
          {t("check.fix")}: {said.fix}
        </p>
      )}
      {source && source.basis === "good-practice" && <p className="mt-1 text-sm text-muted-foreground">{t("check.goodPractice")}</p>}
      {source && source.cite.length > 0 && (
        <details className="mt-1 text-sm">
          <summary className="inline-flex min-h-touch cursor-pointer items-center text-muted-foreground">
            {t("check.source")}: {source.cite.map((c) => citeShort(documents, c)).join("; ")}
          </summary>
          {source.cite.map((c) => (
            <blockquote key={c.doc + c.at} className="mt-2 max-w-prose border-l-2 pl-3">
              <p>«{c.quote}»</p>
              <footer className="mt-1 text-muted-foreground">
                <a href={citeDoc(documents, c)?.url} className="underline underline-offset-4">
                  {citeDoc(documents, c)?.title ?? c.doc}
                </a>
                , {c.at}
              </footer>
            </blockquote>
          ))}
        </details>
      )}
    </li>
  );
}

export function Results({ kit, result, text, run }: { kit: Kit; result: Result; text: string; run: number }) {
  const { t } = useT();
  const { texts, notice, attribution } = useTryData();
  const { decision, report, screening } = result;
  const outlines = outlinesOf(text);
  return (
    // The stamp lands from a larger size: clipped at the screen edge on a narrow screen, so the page never widens.
    <section aria-labelledby="answer" data-decision={decision.outcome} className="max-lg:-mx-5 max-lg:overflow-x-clip max-lg:px-5">
      <h2 id="answer" className="text-sm font-semibold text-muted-foreground">
        {t("check.answer")}
      </h2>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
        <VerdictMark outcome={decision.outcome} className="size-9" />
        <Stamp key={run} tone={decision.outcome === "blocked" ? "accent" : "ink"} className="max-sm:text-base">
          {texts.decision[decision.outcome]}
        </Stamp>
        <span className="text-muted-foreground">{t("check.plots", { count: report.plots.length })}</span>
      </div>

      <h3 className="mt-8 text-xl font-semibold">{t("check.reasons")}</h3>
      {decision.reasons.length === 0 ? (
        <p className="mt-2 text-muted-foreground">{t("check.noReasons")}</p>
      ) : (
        <ul className="mt-2">
          {decision.reasons.map((r, i) => (
            <ReasonRow key={i} result={result} reason={r} />
          ))}
        </ul>
      )}

      <ul className="mt-8 flex flex-col gap-8">
        {report.plots.map((plot, i) => {
          const s = screening[i] ?? null;
          const blocked = plot.outcome === "blocked";
          return (
            <li key={plot.index} className="grid gap-4 border-t pt-6 sm:grid-cols-3" data-plot={plot.label}>
              <div className="max-w-56 sm:col-span-1">
                {s ? (
                  <PlotMap key={run} kit={kit} area={s.area} label={t("check.mapLabel", { label: plot.label })} />
                ) : (
                  <PlotShape points={outlines[plot.index] ?? []} label={t("check.shapeLabel", { label: plot.label })} />
                )}
              </div>
              <div className="min-w-0 sm:col-span-2">
                <p className="font-mono text-lg font-semibold">{plot.label}</p>
                {plot.areaHa !== null && <p className="font-mono text-sm text-muted-foreground">{t("check.area", { ha: plot.areaHa.toFixed(2) })}</p>}
                {s ? (
                  <p className="mt-3 text-xl font-semibold" data-forest={pct(s.forestShare)}>
                    {s.forestPixels > 0 ? t("check.forest", { share: pct(s.forestShare) }) : t("check.noForest")}
                  </p>
                ) : (
                  <p className="mt-3 max-w-prose text-muted-foreground">{blocked ? t("check.notScreened") : t("check.outsideWindow")}</p>
                )}
                {s && <p className="mt-2 max-w-prose text-sm text-muted-foreground">{notice}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-8 max-w-prose text-sm text-muted-foreground">{attribution}</p>
    </section>
  );
}
