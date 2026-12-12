"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { demo, scenarioById } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import { reduce, idle, type RunState } from "@/lib/run";
import { useT } from "@/components/kit/providers";
import { CountUp } from "@/components/kit/count-up";
import { BrowserFrame, PhoneFrame } from "@/components/kit/device";
import { Segmented } from "@/components/kit/segmented";
import { Stamp } from "@/components/kit/stamp";
import { Stepper } from "@/components/kit/stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CustomerScreen, LedgerPanel, SellerScreen } from "@/components/product/screens";

const SWATCHES = ["bg-background", "bg-foreground", "bg-primary", "bg-accent", "bg-secondary", "bg-border"];
const SIZES = ["text-7xl", "text-3xl", "text-xl", "text-lg", "text-base", "text-sm", "text-xs"];

/** /dev: every component in every state, on one page. Look here before building a new screen. */
export function Gallery({ note }: { note: string }) {
  const { t } = useT();
  const [choice, setChoice] = useState("full");
  const [total, setTotal] = useState(demo.ledger.arrivedBefore);
  const request = { amount: demo.request.defaultAmount, note };
  const steps = demo.steps.map((s) => ({ id: s.id, ms: s.ms, label: t(`steps.${s.id}.label`), detail: t(`steps.${s.id}.detail`) }));
  const end = (id: string): RunState => reduce(idle, { type: "finish" }, scenarioById(id));
  const mid: RunState = { phase: "running", step: 2, auto: false, runId: 1 };

  return (
    <div className="mt-10 flex flex-col gap-section">
      <Block title={t("dev.tokens")}>
        <div className="flex flex-wrap gap-3">
          {SWATCHES.map((name) => (
            <div key={name} className="text-xs">
              <div className={`size-16 rounded-lg border border-input ${name}`} />
              <code className="mt-1 block font-mono">{name.slice(3)}</code>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-2">
          {SIZES.map((name) => (
            <p key={name} className={`${name} truncate font-semibold`}>
              {name} {t("stamp.arrived")}
            </p>
          ))}
        </div>
      </Block>

      <Block title={t("dev.buttons")}>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">{t("hero.primary")}</Button>
          <Button>{t("stage.play")}</Button>
          <Button variant="outline">{t("stage.next")}</Button>
          <Button variant="secondary">{t("try.remind")}</Button>
          <Button variant="ghost">{t("stage.reset")}</Button>
          <Button disabled>{t("stage.play")}</Button>
          <Badge>{t("status.arrived")}</Badge>
          <Badge variant="secondary">{t("status.short")}</Badge>
          <Badge variant="outline">{t("status.waiting")}</Badge>
        </div>
      </Block>

      <Block title={t("dev.fields")}>
        <div className="grid max-w-form gap-6">
          <div>
            <Label htmlFor="dev-ok">{t("try.note")}</Label>
            <Input id="dev-ok" placeholder={t("try.notePlaceholder")} className="mt-2" />
          </div>
          <div>
            <Label htmlFor="dev-bad">{t("try.note")}</Label>
            <Input id="dev-bad" aria-invalid aria-describedby="dev-bad-note" className="mt-2" />
            <p id="dev-bad-note" className="mt-2 text-sm font-semibold">{t("dev.fieldError")}</p>
          </div>
          <Segmented
            legend={t("stage.ending")}
            name="dev-ending"
            value={choice}
            onChange={setChoice}
            options={[
              { value: "full", label: t("try.scenarioFull") },
              { value: "short", label: t("try.scenarioShort") },
              { value: "expired", label: t("try.scenarioExpired") },
            ]}
          />
        </div>
      </Block>

      <Block title={t("dev.stepper")}>
        <div className="flex flex-col gap-8">
          <Stepper steps={steps} active={-1} />
          <Stepper steps={steps} active={2} />
          <Stepper steps={steps} active={3} failed />
          <Stepper steps={steps} active={steps.length} />
          <Stepper steps={steps} active={1} layout="list" className="max-w-form" />
        </div>
      </Block>

      <Block title={t("dev.stamp")}>
        <div className="flex flex-wrap items-center gap-8">
          <Stamp>{t("stamp.arrived")}</Stamp>
          <Stamp tone="ink">{t("stamp.short")}</Stamp>
          <Stamp tone="ink">{t("stamp.expired")}</Stamp>
          <CountUp value={total} format={formatMoney} className="font-mono text-3xl font-semibold" />
          <Button variant="outline" onClick={() => setTotal((v) => v + demo.request.defaultAmount)}>
            {t("dev.bump")}
          </Button>
        </div>
      </Block>

      <Block title={t("dev.frames")}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          <PhoneFrame label="idle">
            <SellerScreen run={idle} scenario={scenarioById("full")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="waiting">
            <SellerScreen run={mid} scenario={scenarioById("full")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="arrived">
            <SellerScreen run={end("full")} scenario={scenarioById("full")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="short">
            <SellerScreen run={end("short")} scenario={scenarioById("short")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="expired">
            <SellerScreen run={end("expired")} scenario={scenarioById("expired")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="customer: pay">
            <CustomerScreen run={mid} scenario={scenarioById("full")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="customer: sent">
            <CustomerScreen run={end("full")} scenario={scenarioById("full")} request={request} />
          </PhoneFrame>
          <PhoneFrame label="customer: expired">
            <CustomerScreen run={end("expired")} scenario={scenarioById("expired")} request={request} />
          </PhoneFrame>
        </div>
        <BrowserFrame label="ledger" address="example/ledger" className="mt-10">
          <LedgerPanel run={end("short")} scenario={scenarioById("short")} request={request} />
        </BrowserFrame>
      </Block>

      <Block title={t("dev.toasts")}>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => toast.success(t("try.copied"))}>
            {t("dev.toastOk")}
          </Button>
          <Button variant="outline" onClick={() => toast.error(t("seller.expired"))}>
            {t("dev.toastFail")}
          </Button>
        </div>
      </Block>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-foreground pt-6">
      <h2 className="mb-6 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
