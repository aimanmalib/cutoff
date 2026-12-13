import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { Logo, Mark } from "@/components/kit/logo";
import world from "@/data/world.json";

export const metadata: Metadata = { robots: { index: false } };

// Source of the share card and the home-screen icon. `npm run og` screenshots the two boxes into
// public/og.png (1200×630) and app/apple-icon.png (180×180), so both follow the tokens and the copy.
// The card is the waiting page's world at rest: the plot over the 2020 forest map, the share, the cutoff date.
export default async function ShareCardPage() {
  const { t } = await getT();
  return (
    <main className="flex flex-col items-start gap-8 p-8">
      <div data-og="card" className="flex aspect-[1200/630] w-300 flex-col justify-between border-b-8 border-primary bg-background p-12">
        <Logo className="text-3xl" />
        <p className="max-w-250 text-7xl font-bold tracking-display">{t("launch.title")}</p>
        <div className="flex items-end gap-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- screenshot source, not a page */}
          <img src={world.asset} width={world.width * 5} height={world.height * 5} alt="" className="rounded-xl border" />
          <div className="flex flex-col gap-3 pb-1">
            <p className="text-xl">
              <span className="font-mono text-3xl font-bold">{world.forestPercent}%</span>{" "}
              {t("launch.figure.share", { plot: world.plotId, ha: world.hectares })}
            </p>
            <p className="text-xl">
              {t("launch.cutoffLabel")}{" "}
              <time dateTime={world.cutoff} className="font-mono font-bold whitespace-nowrap text-primary">
                {t("launch.cutoffDate")}
              </time>
            </p>
          </div>
        </div>
      </div>
      <div data-og="icon" className="grid size-45 place-items-center bg-background">
        <Mark className="size-32" />
      </div>
    </main>
  );
}
