/* eslint-disable @next/next/no-img-element -- product screenshots at their own size; next/image adds a loader for nothing */
import Link from "next/link";
import { config } from "@/lib/config";
import world from "@/data/world.json";
import tryData from "@/data/try.json";
import answerShots from "@/data/answer-shots.json";
import { getT } from "@/lib/i18n-server";
import { tryDataFor } from "@/lib/try-data";
import { isWaiting } from "@/lib/gate";
import { Button } from "@/components/ui/button";
import { BrowserFrame } from "@/components/kit/device";
import { WorldFigure } from "@/components/launch/world-figure";
import { HeroCheck } from "@/components/check/hero-check";
import { VerdictMark } from "@/components/check/verdict-mark";
import { DemoVideo } from "@/components/kit/video";

const section = "mx-auto max-w-content px-5 sm:px-8";
const row = "grid gap-3 border-t py-8 lg:grid-cols-12 lg:gap-x-14";
const cta = "h-auto min-h-13 max-w-full py-2 text-center whitespace-normal max-sm:w-full";
const SHOTS = [
  { src: "/product/panel-review-light.png", width: 1000, height: 640, label: "home.panelLabel", address: "one-atlas-asus.atlassian.net/browse/CUT-3" },
  { src: "/product/page-dark.png", width: 820, height: 540, label: "home.pageLabel", address: "one-atlas-asus.atlassian.net/jira/apps/cutoff" },
] as const;

// First screen: the problem in one sentence, one action, and the checker itself with its answer already stamped.
// Then the three answers (each with its real panel in Jira, data/answer-shots.json), the thirteen checks (titles from the
// app's own locales), the 2020 forest map counting one plot, the app in Jira, and the judge path.
export default async function Home() {
  // The layout already shows the waiting page; returning nothing here keeps this page out of the response data too.
  if (await isWaiting()) return null;
  const { t, locale } = await getT();
  const checks = (tryData.texts as Record<string, { checks: Record<string, { title: string }> }>)[locale]?.checks ?? tryData.texts.en.checks;
  const decision = (tryData.texts as Record<string, { decision: Record<string, string> }>)[locale]?.decision ?? tryData.texts.en.decision;

  return (
    <>
      <section className={`${section} flex flex-col gap-5 pt-4 sm:pt-12 lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-12`}>
        {/* On a phone: title, action, the checker with its answer, then the rest. The wrappers dissolve so order-* can do that. */}
        <div className="max-lg:contents lg:col-span-7 lg:flex lg:flex-col lg:gap-7">
          <h1 className="text-7xl font-bold tracking-display text-balance hyphens-auto wrap-break-word max-lg:order-1">{t("home.title")}</h1>
          <p className="max-w-prose text-lg max-lg:order-5">{t("home.lead")}</p>
          <div className="max-lg:contents lg:flex lg:flex-wrap lg:gap-3">
            <Button asChild size="lg" className={`${cta} max-lg:order-2 max-lg:self-start`}>
              <Link href="/try" prefetch={false}>{t("home.primary")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={`${cta} max-lg:order-4 max-lg:self-start`}>
              <Link href="/judges" prefetch={false}>{t("home.secondary")}</Link>
            </Button>
          </div>
          <p className="max-w-prose text-sm text-muted-foreground max-lg:order-6">{t("home.proof")}</p>
        </div>
        <BrowserFrame className="max-lg:order-3 lg:col-span-5" barClassName="max-sm:hidden" label={t("home.checkerLabel")} address={`${new URL(config.url).host}/try`}>
          <HeroCheck data={tryDataFor(locale)} />
        </BrowserFrame>
      </section>

      <div className={`${section} mt-section`}>
        <section aria-labelledby="answers" className={row}>
          <div className="lg:col-span-4">
            <h2 id="answers" className="text-3xl font-bold tracking-display">{t("home.answersTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.answersLead")}</p>
          </div>
          <ul className="flex flex-col lg:col-span-8">
            {answerShots.shots.map((shot) => (
              <li key={shot.answer} className="border-t py-6 first:border-t-0 first:pt-0" data-answer={shot.answer}>
                <div className="flex gap-4">
                  <VerdictMark outcome={shot.answer as "blocked" | "review" | "complete"} className="mt-1" />
                  <div>
                    <h3 className="text-xl font-semibold">{decision[shot.answer]}</h3>
                    <p className="mt-1 max-w-prose text-muted-foreground">{t(`home.answers.${shot.answer}`)}</p>
                  </div>
                </div>
                <figure className="mt-4 overflow-hidden rounded-lg border bg-background sm:ml-10">
                  {/* The picture opens at full size: on a phone the panel text is too small to read in the column. */}
                  <a href={shot.src} className="block focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                    <img src={shot.src} width={shot.width} height={shot.height} alt={t(`home.answerShot.${shot.answer}`)} loading="lazy" className="block h-auto w-full" />
                  </a>
                  <figcaption className="border-t px-3 py-2 font-mono text-xs text-muted-foreground">{shot.issue}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="checks" className={row}>
          <div className="lg:col-span-4">
            <h2 id="checks" className="text-3xl font-bold tracking-display">{t("home.checksTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.checksLead")}</p>
          </div>
          <ol className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
            {Object.entries(checks).map(([id, c]) => (
              <li key={id} className="flex gap-3 border-t py-3">
                <span className="w-10 shrink-0 font-mono text-sm leading-7">{id}</span>
                <span>{c.title}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="map" className={row}>
          <div className="lg:col-span-4">
            <h2 id="map" className="text-3xl font-bold tracking-display">{t("home.mapTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.mapLead")}</p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            <WorldFigure whenSeen />
          </div>
        </section>

        <section aria-labelledby="jira" className={row}>
          <div className="lg:col-span-4">
            <h2 id="jira" className="text-3xl font-bold tracking-display">{t("home.jiraTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.jiraLead")}</p>
          </div>
          <div className="grid gap-8 lg:col-span-8">
            {SHOTS.map((shot) => (
              <BrowserFrame key={shot.src} label={t(shot.label)} address={shot.address}>
                <img src={shot.src} width={shot.width} height={shot.height} alt={t(shot.label)} loading="lazy" className="block h-auto w-full" />
              </BrowserFrame>
            ))}
          </div>
        </section>

        <section aria-labelledby="video" className={row}>
          <div className="lg:col-span-4">
            <h2 id="video" className="text-3xl font-bold tracking-display">{t("home.videoTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.videoLead")}</p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            <DemoVideo
              link={config.video}
              title={t("home.videoPlayer")}
              posterAlt={t("home.videoPoster")}
              pending={t("home.videoPending")}
              open={t("home.video")}
              play={t("home.videoPlay")}
            />
          </div>
        </section>

        <section aria-labelledby="judge" className={row}>
          <div className="lg:col-span-4">
            <h2 id="judge" className="text-3xl font-bold tracking-display">{t("home.judgeTitle")}</h2>
            <p className="mt-3 text-muted-foreground">{t("home.judgeLead")}</p>
          </div>
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div className="flex flex-wrap gap-3">
              {config.install && (
                <Button asChild size="lg" className={cta}>
                  <a href={config.install}>{t("home.install")}</a>
                </Button>
              )}
              <Button asChild size="lg" variant="outline" className={cta}>
                <Link href="/judges" prefetch={false}>{t("home.guide")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className={cta}>
                <a href="/deck">{t("home.deck")}</a>
              </Button>
            </div>
            {!config.install && <p className="text-muted-foreground">{t("home.installPending")}</p>}
          </div>
        </section>

        <section aria-labelledby="limits" className={row}>
          <h2 id="limits" className="text-3xl font-bold tracking-display lg:col-span-4">{t("home.limitsTitle")}</h2>
          <div className="flex max-w-prose flex-col gap-3 lg:col-span-8">
            <p>{t("home.limits")}</p>
            <p className="text-sm text-muted-foreground wrap-anywhere">{world.attribution}</p>
          </div>
        </section>
      </div>
    </>
  );
}
