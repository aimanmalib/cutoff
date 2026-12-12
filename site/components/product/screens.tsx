"use client";

import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck, Link2 } from "lucide-react";
import { cn } from "cn";
import { config, demo, type Scenario } from "@/lib/config";
import { clockAfter, formatMoney } from "@/lib/money";
import { outcome, paidAmount, reached, simElapsed, type RunState } from "@/lib/run";
import { useT } from "@/components/kit/providers";
import { CountUp } from "@/components/kit/count-up";
import { Mark } from "@/components/kit/logo";
import { Stamp } from "@/components/kit/stamp";
import { Badge } from "@/components/ui/badge";

// SAMPLE PRODUCT. These three screens are what an entry replaces first; the kit components they use stay.
export type Request = { amount: number; note: string };
type ScreenProps = { run: RunState; scenario: Scenario; request: Request };
type SellerProps = ScreenProps & { claimFirst?: boolean };
type CustomerProps = ScreenProps & { preview?: boolean };

const enter = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.25 } };
export const payLink = `${config.slug}.example/p/${demo.ledger.newRow.id}`;

/** What the seller holds: the customer's claim (a screenshot) next to what actually arrived. */
export function SellerScreen({ run, scenario, request, claimFirst = false }: SellerProps) {
  const { t } = useT();
  const state = outcome(run, scenario);
  const paid = paidAmount(request.amount, scenario);
  // claimFirst: the hero opens on the problem (a screenshot, unverified) before anything has moved.
  const claimed = claimFirst || reached(run, "paid") || state === "expired";
  const amount = formatMoney(request.amount);
  const time = clockAfter(demo.clock.startsAt, simElapsed(run, scenario));

  return (
    <div className="flex h-full flex-col gap-3 text-left">
      <p className="flex items-baseline gap-1.5 text-sm font-semibold">
        {demo.ledger.newRow.customer}
        <span className="text-xs font-normal text-muted-foreground">{t("chat.from")}</span>
      </p>

      <AnimatePresence initial={false}>
        {claimed && (
          <motion.div key="claim" {...enter} className="rounded-xl rounded-tl-sm bg-secondary p-2.5 text-sm @3xs:p-3">
            <p className="@max-3xs:hidden">{t("chat.message")}</p>
            <Claim amount={amount} className="@3xs:mt-2" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-auto rounded-xl border border-foreground p-3 @3xs:p-4" data-outcome={state}>
        {state === "idle" ? (
          <>
            <p className="font-semibold">{t("seller.idle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("seller.idleDetail")}</p>
          </>
        ) : (
          <>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold @max-3xs:hidden">
              <Mark className="size-3.5" />
              {config.name}
            </p>
            <p className="truncate text-xs text-muted-foreground @max-3xs:hidden">
              {t("seller.for")} {request.note}
            </p>
            {/* asked and arrived are both on screen, labelled: a lone "RM 40.00" reads as the price */}
            <dl className="@3xs:mt-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <dt className="text-muted-foreground">{t("seller.asked")}</dt>
                <dd className="font-mono font-semibold">{amount}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-xs text-muted-foreground">{t("seller.landed")}</dt>
                <dd className="font-mono text-xs font-semibold @3xs:text-xl">
                  <CountUp key={run.runId} value={state === "arrived" ? request.amount : state === "short" ? paid : 0} format={formatMoney} />
                </dd>
              </div>
            </dl>
            <div className="mt-2 text-sm">
              {state === "waiting" && <p className="font-semibold">{t("seller.waiting", { amount })}</p>}
              {state === "arrived" && (
                <>
                  <Stamp>{t("stamp.arrived")}</Stamp>
                  <p className="mt-2 text-muted-foreground @max-3xs:hidden">{t("seller.arrivedDetail", { time })}</p>
                </>
              )}
              {state === "short" && (
                <>
                  <Stamp tone="ink">{t("stamp.short")}</Stamp>
                  <p className="mt-2 font-semibold">{t("seller.shortDetail", { owed: formatMoney(request.amount - paid) })}</p>
                </>
              )}
              {state === "expired" && (
                <>
                  <Stamp tone="ink">{t("stamp.expired")}</Stamp>
                  <p className="mt-2 font-semibold">{t("seller.expiredDetail")}</p>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The customer's evidence: a screenshot that says the transfer went through. The product's whole point is that this proves nothing. */
export function Claim({ amount, className }: { amount: string; className?: string }) {
  const { t } = useT();
  return (
    <div className={cn("rounded-md border bg-background p-2", className)}>
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        <CircleCheck aria-hidden="true" className="size-3 shrink-0" />
        {t("chat.screenshot")}
      </p>
      <p className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="font-mono text-sm font-semibold">{amount}</span>
        <Badge variant="outline" className="@max-3xs:hidden">
          {t("chat.unverified")}
        </Badge>
      </p>
    </div>
  );
}

/** What the customer holds: a link, an amount, one button. */
export function CustomerScreen({ run, scenario, request, preview = false }: CustomerProps) {
  const { t } = useT();
  const state = outcome(run, scenario);
  const amount = formatMoney(request.amount);
  const paid = paidAmount(request.amount, scenario);
  // preview: the judge path shows the pay page while the form is still being typed.
  const sent = preview || reached(run, "requested") || (run.phase === "failed" && state === "expired");
  const opened = preview || reached(run, "opened");
  const paying = run.phase === "running" && demo.steps[run.step]?.id === "paid";
  const hasPaid = reached(run, "paid");

  if (!sent) {
    return <p className="m-auto text-center text-sm text-muted-foreground">{t("customer.notSent")}</p>;
  }
  if (!opened) {
    return (
      <div className="flex h-full flex-col gap-3 text-left">
        <motion.div {...enter} className={cn("rounded-xl rounded-tl-sm bg-secondary p-3 text-sm", state === "expired" && "opacity-60")}>
          <p className="font-semibold">{t("customer.linkFrom", { seller: demo.sellerName })}</p>
          <p className="mt-1 flex items-center gap-1 font-mono text-xs break-all">
            <Link2 aria-hidden="true" className="size-3 shrink-0" />
            {payLink}
          </p>
        </motion.div>
        {state === "expired" && (
          <p className="mt-auto flex items-start gap-1.5 text-sm font-semibold">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t("customer.expired")}
          </p>
        )}
      </div>
    );
  }
  return (
    <motion.div {...enter} className="flex h-full flex-col text-left">
      <p className="text-sm text-muted-foreground">{t("customer.asking", { seller: demo.sellerName })}</p>
      <p className="mt-1 font-mono text-xl font-semibold @3xs:text-3xl">{amount}</p>
      <p className="mt-1 truncate text-sm">{request.note}</p>
      <div className="mt-auto">
        {state === "arrived" && <Stamp className="mb-3">{t("stamp.arrived")}</Stamp>}
        {hasPaid ? (
          <p className="flex items-start gap-1.5 text-sm font-semibold">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {paid < request.amount ? t("customer.sentShort", { paid: formatMoney(paid), amount }) : t("customer.sent")}
          </p>
        ) : (
          <motion.div
            aria-hidden="true"
            animate={{ scale: paying ? 0.96 : 1 }}
            className={cn(
              "flex min-h-touch items-center justify-center rounded-lg px-2 text-center text-sm font-semibold",
              paying ? "bg-foreground text-background" : "bg-primary text-primary-foreground",
            )}
          >
            {t("customer.pay", { amount })}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

/** What the seller's books show: one running total, one row per request. */
export function LedgerPanel({ run, scenario, request }: ScreenProps) {
  const { t } = useT();
  const state = outcome(run, scenario);
  const landed = state === "arrived" ? request.amount : state === "short" ? paidAmount(request.amount, scenario) : 0;
  const rows = [
    ...(state === "idle" ? [] : [{ ...demo.ledger.newRow, amount: request.amount, time: clockAfter(demo.clock.startsAt, 0).slice(0, 5), state }]),
    ...demo.ledger.rows.map((row) => ({ ...row, state: "arrived" as const })),
  ];
  const badge = { waiting: "outline", arrived: "default", short: "secondary", expired: "secondary" } as const;

  return (
    <div className="text-left">
      <p className="text-sm text-muted-foreground">{t("ledger.title")}</p>
      <p className="font-mono text-3xl font-semibold" data-testid="ledger-total">
        <CountUp value={demo.ledger.arrivedBefore + landed} format={formatMoney} />
      </p>
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">{t("ledger.caption")}</caption>
        <thead>
          <tr className="border-b border-foreground text-left">
            <th scope="col" className="py-2 pr-3 font-semibold @max-md:hidden">{t("ledger.request")}</th>
            <th scope="col" className="py-2 pr-3 font-semibold">{t("ledger.customer")}</th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">{t("ledger.amount")}</th>
            <th scope="col" className="py-2 text-right font-semibold">{t("ledger.status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b" data-row={row.id}>
              <td className="py-2.5 pr-3 font-mono text-xs @max-md:hidden">{row.id}</td>
              <td className="py-2.5 pr-3">{row.customer}</td>
              <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{formatMoney(row.amount)}</td>
              <td className="py-2.5 text-right">
                <Badge variant={badge[row.state as keyof typeof badge]}>{t(`status.${row.state}`)}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
