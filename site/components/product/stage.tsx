"use client";

import { useEffect, useState } from "react";
import { Play, RotateCcw, SkipForward } from "lucide-react";
import { config, demo } from "@/lib/config";
import { clockAfter, formatMoney } from "@/lib/money";
import { outcome, paidAmount, simElapsed, useRun } from "@/lib/run";
import { useT } from "@/components/kit/providers";
import { CountUp } from "@/components/kit/count-up";
import { BrowserFrame, PhoneFrame } from "@/components/kit/device";
import { Segmented } from "@/components/kit/segmented";
import { Stepper } from "@/components/kit/stepper";
import { Button } from "@/components/ui/button";
import { CustomerScreen, LedgerPanel, SellerScreen } from "@/components/product/screens";

const capitalise = (id: string) => id[0].toUpperCase() + id.slice(1);
const clock = (seconds: number) => clockAfter(demo.clock.startsAt, seconds);

/**
 * Demo stage: every actor on one screen, a timed stepper above them, a clock that runs fast, and endings that fail.
 * This is what goes on the projector. Play runs it, Next walks it one step at a time while you talk.
 */
export function Stage({ note, lead }: { note: string; lead: string }) {
  const { t } = useT();
  const [scenarioId, setScenarioId] = useState(demo.scenarios[0].id);
  const { state, scenario, dispatch } = useRun(scenarioId);
  const request = { amount: demo.request.defaultAmount, note };
  const result = outcome(state, scenario);
  const ended = state.phase === "arrived" || state.phase === "failed";

  // Changing the ending mid-run would mix two stories: start clean.
  useEffect(() => {
    dispatch({ type: "reset" });
  }, [scenarioId, dispatch]);

  const amount = formatMoney(request.amount);
  const caption =
    result === "idle" ? t("stage.captionIdle")
    : result === "arrived" ? t("stage.captionDone")
    : result === "short" ? t("stage.captionShort", { amount, paid: formatMoney(paidAmount(request.amount, scenario)) })
    : result === "expired" ? t("stage.captionExpired")
    : t(`stage.caption${capitalise(demo.steps[state.step].id)}`);

  const steps = demo.steps.map((s) => ({ id: s.id, ms: s.ms, label: t(`steps.${s.id}.label`) }));
  const screens = { run: state, scenario, request };

  return (
    <div data-phase={result} className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,0.3fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-display">{t("stage.title")}</h1>
          <p className="mt-3 text-muted-foreground">{lead}</p>
        </div>
        <Segmented
          legend={t("stage.ending")}
          name="ending"
          value={scenarioId}
          onChange={setScenarioId}
          options={[
            { value: "full", label: t("try.scenarioFull") },
            { value: "short", label: t("try.scenarioShort") },
            { value: "expired", label: t("try.scenarioExpired") },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => dispatch({ type: "play" })} disabled={state.phase === "running" && state.auto}>
            <Play aria-hidden="true" />
            {ended ? t("stage.replay") : t("stage.play")}
          </Button>
          <Button variant="outline" onClick={() => dispatch({ type: "next" })} disabled={ended}>
            <SkipForward aria-hidden="true" />
            {t("stage.next")}
          </Button>
          <Button variant="ghost" onClick={() => dispatch({ type: "reset" })} disabled={state.phase === "idle"}>
            <RotateCcw aria-hidden="true" />
            {t("stage.reset")}
          </Button>
        </div>
        <p className="text-sm">
          <span className="block text-muted-foreground">{t("stage.clock")}</span>
          <CountUp value={simElapsed(state, scenario)} format={clock} seconds={0.8} className="font-mono text-xl font-semibold" />
        </p>
        <p aria-live="polite" data-testid="caption" className="min-h-24 border-l-2 border-primary pl-4 text-xl font-semibold">
          {caption}
        </p>
      </div>

      <div className="min-w-0">
        <Stepper steps={steps} active={state.step} failed={state.phase === "failed"} runId={state.runId} />
        <div className="mt-8 grid grid-cols-2 items-start gap-x-4 gap-y-10 lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:gap-x-6">
          <PhoneFrame label={t("stage.seller")} className="lg:w-70">
            <SellerScreen {...screens} />
          </PhoneFrame>
          <PhoneFrame label={t("stage.customer")} className="lg:w-70">
            <CustomerScreen {...screens} />
          </PhoneFrame>
          <BrowserFrame label={t("stage.ledger")} address={`${config.slug}.example/ledger`} className="max-lg:col-span-2">
            <LedgerPanel {...screens} />
          </BrowserFrame>
        </div>
      </div>
    </div>
  );
}
