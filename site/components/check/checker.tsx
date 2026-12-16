"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { useT } from "@/components/kit/providers";
import { Segmented } from "@/components/kit/segmented";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { loadKit, type Kit, type Result, type TryData } from "@/lib/engine";
import { TryDataProvider } from "./data";
import { Results } from "./results";

const MB = 1024 * 1024;

/**
 * The /try page: paste or open GeoJSON (or pick an example), then «Check plots». The app's own engine runs here in the
 * browser (lib/engine.ts); nothing leaves the page. One answer for the shipment, then each plot on the 2020 forest map.
 */
export function Checker({ data }: { data: TryData }) {
  const { t } = useT();
  const { examples } = data;
  const [pick, setPick] = useState(examples[0]!.id);
  const [text, setText] = useState(examples[0]!.text);
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ result: Result; text: string; run: number } | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLDivElement>(null);

  // Start loading at once so the first click is instant; a failure is shown when the visitor asks for a check.
  useEffect(() => {
    loadKit(data).then(setKit, () => undefined);
  }, [data]);

  const choose = (id: string) => {
    const ex = examples.find((e) => e.id === id);
    if (!ex) return;
    setPick(id);
    setText(ex.text);
    setError(null);
  };

  const open = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > data.maxBytes) {
      setError(t("check.errorSize", { mb: Math.round(data.maxBytes / MB) }));
      return;
    }
    setText(await file.text());
    setPick("");
    setError(null);
  };

  const run = async () => {
    if (!text.trim()) {
      setError(t("check.errorEmpty"));
      field.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ready = kit ?? (await loadKit(data));
      setKit(ready);
      const label = examples.find((e) => e.id === pick)?.label ?? data.context.supplier;
      const result = ready.check(text, data.context, label);
      setDone((prev) => ({ result, text, run: (prev?.run ?? 0) + 1 }));
      toast(t("check.toast", { count: result.report.plots.length }));
      requestAnimationFrame(() => answer.current?.focus({ preventScroll: true }));
      requestAnimationFrame(() => {
        const box = answer.current?.getBoundingClientRect();
        if (box && box.top > window.innerHeight * 0.6) answer.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    } catch {
      setError(t("check.errorLoad"));
    } finally {
      setBusy(false);
    }
  };

  const { bbox } = data.tile;
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="min-w-0">
        <h1 className="text-7xl font-bold tracking-display">{t("check.title")}</h1>
        <p className="mt-4 max-w-prose text-lg text-muted-foreground">{t("check.lead")}</p>
        <form
          className="mt-8 flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void run();
          }}
        >
          <Segmented
            legend={t("check.examples")}
            name="example"
            value={pick}
            options={examples.map((e) => ({ value: e.id, label: t(`check.example.${e.id}`) }))}
            onChange={choose}
          />
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="geojson">{t("check.file")}</Label>
            <p id="geojson-help" className="text-sm text-muted-foreground">
              {t("check.fileHelp", { country: data.context.country, commodity: data.context.commodity })}
            </p>
            <textarea
              id="geojson"
              ref={field}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setPick("");
              }}
              spellCheck={false}
              rows={14}
              aria-describedby={error ? "geojson-help check-error" : "geojson-help"}
              aria-invalid={error ? true : undefined}
              className="min-h-touch w-full resize-y rounded-lg border border-input bg-background p-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            {error && (
              <p id="check-error" role="alert" className="font-semibold">
                {error}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" data-run disabled={busy} className="max-sm:w-full">
              {busy ? t("check.running") : t("check.run")}
            </Button>
            <Button asChild variant="outline" size="lg" className="cursor-pointer max-sm:w-full">
              <label>
                {t("check.open")}
                <input type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={open} className="sr-only" />
              </label>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("check.window", { minLat: bbox.minLat, maxLat: bbox.maxLat, minLon: -bbox.maxLon, maxLon: -bbox.minLon })}
          </p>
        </form>
      </div>
      <div ref={answer} tabIndex={-1} className="min-w-0 scroll-mt-6 outline-none" aria-live="polite">
        {done && kit ? (
          <TryDataProvider data={data}>
            <Results kit={kit} result={done.result} text={done.text} run={done.run} />
          </TryDataProvider>
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-muted-foreground lg:mt-24">{kit || error ? t("check.empty") : t("check.loading")}</p>
        )}
      </div>
    </div>
  );
}
