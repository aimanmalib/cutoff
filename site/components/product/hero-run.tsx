"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { demo } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import { outcome, paidAmount, useRun } from "@/lib/run";
import { useT } from "@/components/kit/providers";
import { CountUp } from "@/components/kit/count-up";
import { PhoneFrame } from "@/components/kit/device";
import { Stamp } from "@/components/kit/stamp";
import { Stepper } from "@/components/kit/stepper";
import { Button } from "@/components/ui/button";
import { Claim, SellerScreen } from "@/components/product/screens";

// `skipped`: the run did not play because the visitor asked for less motion (set after hydration, so the attribute is real).
type Run = ReturnType<typeof useRun> & { skipped: boolean };
const HeroContext = createContext<Run | null>(null);
const useHero = () => {
  const value = useContext(HeroContext);
  if (!value) throw new Error("hero parts must sit inside <HeroRun>");
  return value;
};

const AUTOPLAY_DELAY_MS = 700;

/**
 * One run shared by the phone and the rail. It plays once on load: the single unprompted motion on the page.
 * Which ending it plays is data (data/demo.json → hero.scenario). Pick the ending that shows the CONFLICT the headline
 * names: three pairs of blind readers marked the happy ending down because "the screenshot was true, so the product added nothing".
 */
export function HeroRun({ children }: { children: ReactNode }) {
  const run = useRun(demo.hero.scenario);
  const reduce = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const { dispatch } = run;
  useEffect(() => {
    if (reduce) {
      setSkipped(true);
      dispatch({ type: "finish" });
      return;
    }
    const timer = setTimeout(() => dispatch({ type: "play" }), AUTOPLAY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [dispatch, reduce]);
  return <HeroContext.Provider value={{ ...run, skipped }}>{children}</HeroContext.Provider>;
}

export function HeroPhone({ note }: { note: string }) {
  const { state, scenario, dispatch, skipped } = useHero();
  const { t } = useT();
  // Before the first tick the server-rendered phone already shows a request waiting, never an empty screen.
  const shown = state.phase === "idle" ? { ...state, phase: "running" as const, step: 0 } : state;
  return (
    <div className="flex flex-col items-center max-lg:hidden" data-autoplay={skipped ? "off" : "on"}>
      <PhoneFrame label={t("stage.seller")} className="w-70">
        <div role="img" aria-label={t("hero.frameLabel")} className="h-full">
          <div aria-hidden="true" className="h-full">
            <SellerScreen run={shown} scenario={scenario} request={{ amount: demo.request.defaultAmount, note }} claimFirst />
          </div>
        </div>
      </PhoneFrame>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => dispatch({ type: "play" })}
        disabled={state.phase === "running" || state.phase === "idle"}
        className="mt-3"
      >
        <RotateCcw aria-hidden="true" />
        {t("hero.replay")}
      </Button>
    </div>
  );
}

/**
 * The same run on a phone. A phone does not need a drawn phone around the product: the claim (a screenshot, unverified)
 * and the outcome (the stamp) sit in the FIRST screen, above the primary action. Hidden from lg up, where HeroPhone shows.
 */
export function HeroCard() {
  const { state, scenario, skipped } = useHero();
  const { t } = useT();
  const amount = demo.request.defaultAmount;
  const result = state.phase === "idle" ? "waiting" : outcome(state, scenario);
  const landed = result === "arrived" ? amount : result === "short" ? paidAmount(amount, scenario) : 0;
  const ended = result !== "waiting";
  return (
    <div role="img" aria-label={t("hero.frameLabel")} className="lg:hidden" data-autoplay={skipped ? "off" : "on"}>
      <div aria-hidden="true" data-outcome={result} className="grid grid-cols-2 gap-x-2 gap-y-1">
        <p className="text-xs font-semibold">{t("hero.cardClaim")}</p>
        <p className="text-xs font-semibold">{t("hero.cardTruth")}</p>
        <Claim amount={formatMoney(amount)} className="bg-secondary" />
        <div className="flex flex-col justify-between rounded-md border border-foreground p-2">
          <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="font-mono text-sm font-semibold">
              {ended ? <CountUp key={state.runId} value={landed} format={formatMoney} /> : formatMoney(0)}
            </span>
            {ended && (
              <Stamp tone={result === "arrived" ? "accent" : "ink"} className="border-2 px-1.5 text-xs">
                {t(`stamp.${result}`)}
              </Stamp>
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {result === "short" ? t("seller.shortDetail", { owed: formatMoney(amount - landed) }) : t(`status.${result}`)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function HeroRail() {
  const { state } = useHero();
  const { t } = useT();
  const steps = demo.steps.map((s) => ({ id: s.id, ms: s.ms, label: t(`steps.${s.id}.label`) }));
  return <Stepper steps={steps} active={state.phase === "idle" ? 0 : state.step} failed={state.phase === "failed"} runId={state.runId} />;
}
