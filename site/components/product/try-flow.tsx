"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CircleAlert, Copy } from "lucide-react";
import { config, demo } from "@/lib/config";
import { clockAfter, formatMoney } from "@/lib/money";
import { outcome, paidAmount, simElapsed, useRun } from "@/lib/run";
import { useT } from "@/components/kit/providers";
import { PhoneFrame } from "@/components/kit/device";
import { Segmented } from "@/components/kit/segmented";
import { Stamp } from "@/components/kit/stamp";
import { Stepper } from "@/components/kit/stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CustomerScreen, payLink, type Request } from "@/components/product/screens";

type Errors = { amount?: string; note?: string };

/**
 * The judge path: the whole product on one screen. form → waiting → arrived, plus the two endings that fail.
 * Every state is reachable in under ten seconds without a wallet, a login or a key.
 */
export function TryFlow() {
  const { t } = useT();
  const id = useId();
  const [scenarioId, setScenarioId] = useState(demo.scenarios[0].id);
  const { state, scenario, dispatch } = useRun(scenarioId);
  const [amountText, setAmountText] = useState(String(demo.request.defaultAmount));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [request, setRequest] = useState<Request>({ amount: demo.request.defaultAmount, note: "" });
  const heading = useRef<HTMLHeadingElement>(null);
  const amountField = useRef<HTMLInputElement>(null);
  const noteField = useRef<HTMLInputElement>(null);

  const result = outcome(state, scenario);
  const { min, max } = demo.request;
  const amount = formatMoney(request.amount);
  const paid = paidAmount(request.amount, scenario);
  const time = clockAfter(demo.clock.startsAt, simElapsed(state, scenario));

  // A new state gets announced, receives focus, and (when the run ends) a toast with the same words as the heading.
  useEffect(() => {
    if (result === "idle") return;
    heading.current?.focus();
    if (result === "arrived") toast.success(t("seller.arrived", { amount: formatMoney(request.amount) }));
    if (result === "short") toast.error(t("seller.short", { paid: formatMoney(paidAmount(request.amount, scenario)) }));
    if (result === "expired") toast.error(t("seller.expired"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per outcome, not on every keystroke
  }, [result]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(amountText.replace(",", "."));
    const next: Errors = {};
    if (amountText.trim() === "") next.amount = t("try.errorAmountRequired");
    else if (!Number.isFinite(value) || value < min || value > max) next.amount = t("try.errorAmountRange", { min: formatMoney(min), max: formatMoney(max) });
    if (note.trim() === "") next.note = t("try.errorNoteRequired");
    setErrors(next);
    if (next.amount) return amountField.current?.focus();
    if (next.note) return noteField.current?.focus();
    setRequest({ amount: value, note: note.trim() });
    dispatch({ type: "play" });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${payLink}`);
      toast.success(t("try.copied"));
    } catch {
      toast.error(t("try.copyFailed"));
    }
  };

  const steps = demo.steps.map((s) => ({ id: s.id, ms: s.ms, label: t(`steps.${s.id}.label`), detail: t(`steps.${s.id}.detail`) }));
  const title =
    result === "idle" ? t("try.title")
    : result === "waiting" ? t("seller.waiting", { amount })
    : result === "arrived" ? t("seller.arrived", { amount })
    : result === "short" ? t("seller.short", { paid: formatMoney(paid) })
    : t("seller.expired");
  const lead =
    result === "idle" ? t("try.lead")
    : result === "waiting" ? t("try.waitingLead")
    : result === "arrived" ? t("try.arrivedLead", { time })
    : result === "short" ? t("try.shortLead", { owed: formatMoney(request.amount - paid) })
    : t("try.expiredLead");

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,calc(var(--content-max)*0.375))_auto] lg:justify-start lg:gap-24" data-phase={result}>
      <div className="max-w-form min-w-0">
        {result === "arrived" && <Stamp className="mb-5">{t("stamp.arrived")}</Stamp>}
        {result === "short" && <Stamp tone="ink" className="mb-5">{t("stamp.short")}</Stamp>}
        {result === "expired" && <Stamp tone="ink" className="mb-5">{t("stamp.expired")}</Stamp>}
        <div aria-live="polite">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-display outline-none">
            {title}
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">{lead}</p>
        </div>

        {result === "idle" && (
          <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-6">
            <div>
              <Label htmlFor={`${id}-amount`}>{t("try.amount", { symbol: config.currencySymbol })}</Label>
              <Input
                ref={amountField}
                id={`${id}-amount`}
                name="amount"
                inputMode="decimal"
                autoComplete="off"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                aria-invalid={!!errors.amount}
                aria-describedby={`${id}-amount-help`}
                className="mt-2 font-mono"
              />
              <FieldNote id={`${id}-amount-help`} error={errors.amount} help={t("try.amountHelp", { min: formatMoney(min), max: formatMoney(max) })} />
            </div>
            <div>
              <Label htmlFor={`${id}-note`}>{t("try.note")}</Label>
              <Input
                ref={noteField}
                id={`${id}-note`}
                name="note"
                autoComplete="off"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("try.notePlaceholder")}
                aria-invalid={!!errors.note}
                aria-describedby={errors.note ? `${id}-note-help` : undefined}
                className="mt-2"
              />
              <FieldNote id={`${id}-note-help`} error={errors.note} />
            </div>
            <Segmented
              legend={t("try.scenario")}
              name="scenario"
              value={scenarioId}
              onChange={setScenarioId}
              options={[
                { value: "full", label: t("try.scenarioFull") },
                { value: "short", label: t("try.scenarioShort") },
                { value: "expired", label: t("try.scenarioExpired") },
              ]}
            />
            <Button type="submit" size="lg" className="self-start">
              {t("try.submit")}
            </Button>
          </form>
        )}

        {result !== "idle" && (
          <div className="mt-8">
            <p className="text-sm font-semibold">{t("try.link")}</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-input px-4 py-3 font-mono text-sm">{payLink}</code>
              <Button type="button" variant="outline" onClick={copy}>
                <Copy aria-hidden="true" />
                {t("try.copy")}
              </Button>
            </div>
            <Stepper
              steps={steps}
              active={state.step}
              failed={state.phase === "failed"}
              layout="list"
              runId={state.runId}
              className="mt-8"
            />
            {result !== "waiting" && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Button type="button" size="lg" onClick={() => dispatch({ type: "reset" })}>
                  {t("try.again")}
                </Button>
                {result === "short" && (
                  <Button type="button" size="lg" variant="outline" onClick={() => toast.success(t("try.reminded"))}>
                    {t("try.remind")}
                  </Button>
                )}
                {result === "arrived" && (
                  <Button asChild size="lg" variant="outline">
                    <Link href="/stage" prefetch={false}>{t("try.seeStage")}</Link>
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="max-lg:hidden">
        <PhoneFrame label={t("try.customerView")} className="w-70">
          <div aria-hidden="true" className="h-full">
            <CustomerScreen
              run={state}
              scenario={scenario}
              preview={result === "idle"}
              request={result === "idle" ? { amount: Number(amountText.replace(",", ".")) || 0, note: note || t("try.notePlaceholder") } : request}
            />
          </div>
        </PhoneFrame>
      </div>
    </div>
  );
}

function FieldNote({ id, error, help }: { id: string; error?: string; help?: string }) {
  if (!error && !help) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm">
      {error ? (
        <>
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <span className="font-semibold" role="alert">{error}</span>
        </>
      ) : (
        <span className="text-muted-foreground">{help}</span>
      )}
    </p>
  );
}
