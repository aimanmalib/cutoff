import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n-server";
import { Logo } from "@/components/kit/logo";
import { LangToggle } from "@/components/kit/lang-toggle";
import { WorldFigure } from "@/components/launch/world-figure";
import world from "@/data/world.json";

// The waiting page (late reveal, PRD D255 + RT-P4). Until kit.config.json site.publicAt the layouts render this on every
// page (lib/gate.ts), and proxy.ts adds X-Robots-Tag noindex. It must still pass the house visual floor on its own:
// brand mark in the header, a real image, four sections, share card and description in the raw HTML.
export async function launchMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = t("launch.meta.title");
  const description = t("launch.meta.description");
  return {
    title,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      title,
      description,
      url: "/",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: t("launch.title") }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  };
}

const SECTIONS = ["when", "forge", "who", "source"] as const;

export async function LaunchView() {
  const { t } = await getT();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-background focus:px-4 focus:py-3 focus:font-semibold">
        {t("nav.skip")}
      </a>
      <header className="mx-auto flex max-w-content items-center justify-between gap-4 px-5 py-2 sm:px-8 sm:py-3">
        <Link href="/" prefetch={false} aria-label={t("nav.home")} className="inline-flex min-h-touch items-center">
          <Logo />
        </Link>
        <LangToggle />
      </header>

      <main id="main">
        <section className="mx-auto max-w-content px-5 pt-6 sm:px-8 sm:pt-12">
          <h1 className="max-w-5xl text-7xl font-bold tracking-display text-balance hyphens-auto wrap-break-word">{t("launch.title")}</h1>
          <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-12 lg:gap-x-14">
            <p className="text-lg lg:col-span-4 lg:col-start-1 lg:row-start-1">{t("launch.lead")}</p>
            <div className="lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
              <WorldFigure />
            </div>
            <p className="text-base lg:col-span-4 lg:col-start-1 lg:row-start-2 lg:self-end">
              {t("launch.cutoffLabel")}
              <time dateTime={world.cutoff} className="mt-1 block font-mono text-3xl font-bold text-primary">
                {t("launch.cutoffDate")}
              </time>
            </p>
          </div>
        </section>

        <div className="mx-auto mt-section max-w-content px-5 sm:px-8">
          {SECTIONS.map((key) => (
            <section key={key} aria-labelledby={`launch-${key}`} className="grid gap-3 border-t py-8 lg:grid-cols-12 lg:gap-x-14">
              <h2 id={`launch-${key}`} className="text-3xl font-bold tracking-display lg:col-span-4">
                {t(`launch.${key}.title`)}
              </h2>
              <div className="flex max-w-prose flex-col gap-3 text-base lg:col-span-8">
                <p>{t(`launch.${key}.body`)}</p>
                {key === "source" && (
                  <>
                    <p className="text-sm text-muted-foreground wrap-anywhere">{world.attribution}</p>
                    <p>{t("launch.source.limits")}</p>
                  </>
                )}
              </div>
            </section>
          ))}
        </div>
      </main>

      <footer className="mt-section border-t">
        <p className="mx-auto max-w-content px-5 py-6 text-sm text-muted-foreground sm:px-8">{t("launch.footer")}</p>
      </footer>
    </>
  );
}
