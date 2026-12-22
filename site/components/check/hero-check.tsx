"use client";

import { useEffect, useMemo, useState } from "react";
import { useT } from "@/components/kit/providers";
import { Segmented } from "@/components/kit/segmented";
import { Stamp } from "@/components/kit/stamp";
import { loadKit, type Kit, type ShipmentOutcome, type TryData } from "@/lib/engine";
import { TryDataProvider } from "./data";
import { PlotFigure, pct } from "./plot-figure";
import { reasonText } from "./texts";
import { VerdictMark } from "./verdict-mark";

/**
 * The first screen's checker: the examples of /try, answered by the same engine in this browser, one tap each.
 * The stamp is there before the engine has loaded: data/try.json carries each example's answer, computed by that same
 * engine (scripts/jana-laman.mjs). The live run then adds the plot on the map and the reason.
 * The stamp and the choices sit above the details, so nothing moves under the finger when an answer is longer.
 */
export function HeroCheck({ data }: { data: TryData }) {
  const { t } = useT();
  const { examples, texts, notice } = data;
  const [pick, setPick] = useState(examples[0]!.id);
  const [kit, setKit] = useState<Kit | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadKit(data).then(setKit, () => setFailed(true));
  }, [data]);

  const example = examples.find((e) => e.id === pick) ?? examples[0]!;
  const result = useMemo(() => kit?.check(example.text, data.context, example.label), [kit, example, data.context]);
  const outcome = result?.decision.outcome ?? (example.expected.decision as ShipmentOutcome);
  const reason = result?.decision.reasons[0];
  const plot = result?.report.plots[0];
  const screened = result?.screening[0] ?? null;
  const said = reason && reasonText(texts, reason);

  return (
    <TryDataProvider data={data}>
      <div data-testid="hero-check" data-live={Boolean(result)}>
        <div aria-live="polite" data-decision={outcome} className="flex min-h-14 items-center gap-3">
          <VerdictMark outcome={outcome} className="size-8" />
          <Stamp key={pick} tone={outcome === "blocked" ? "accent" : "ink"} className="text-base">
            {texts.decision[outcome]}
          </Stamp>
        </div>
        <Segmented
          className="mt-3"
          legend={t("check.examples")}
          name="hero-example"
          value={pick}
          options={examples.map((e) => ({ value: e.id, label: t(`check.example.${e.id}`) }))}
          onChange={setPick}
        />
        {failed ? (
          <p role="alert" className="mt-5 font-semibold">
            {t("check.errorLoad")}
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-5 gap-4 lg:min-h-56">
            <div className="col-span-2">
              {kit && plot ? (
                <PlotFigure key={pick} kit={kit} screened={screened} index={plot.index} plotLabel={plot.label} text={example.text} />
              ) : (
                <div className="aspect-square rounded-lg border bg-secondary" />
              )}
            </div>
            {plot ? (
              <div className="col-span-3 min-w-0">
                <p className="flex flex-wrap gap-x-3 font-mono text-sm">
                  <span className="font-semibold">{plot.label}</span>
                  {plot.areaHa !== null && <span className="text-muted-foreground">{t("check.area", { ha: plot.areaHa.toFixed(2) })}</span>}
                </p>
                {screened && (
                  <p className="mt-1 text-lg font-semibold">
                    {screened.forestPixels > 0 ? t("check.forest", { share: pct(screened.forestShare) }) : t("check.noForest")}
                  </p>
                )}
                <p className="mt-1 text-sm">{said ? (said.text ?? t("check.outsideWindow")) : t("check.noReasons")}</p>
                {reason && <p className="mt-1 text-sm font-semibold">{texts.actor[reason.actor]}</p>}
                {screened && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
              </div>
            ) : (
              <p className="col-span-3 text-sm text-muted-foreground">{t("check.loading")}</p>
            )}
          </div>
        )}
      </div>
    </TryDataProvider>
  );
}
