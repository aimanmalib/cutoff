import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { config } from "@/lib/config";
import { getT } from "@/lib/i18n-server";
import { isWaiting } from "@/lib/gate";
import { Guide } from "@/components/judges/guide";

// docs/JUDGES.md, copied to content/judges.md by scripts/jana-laman.mjs (one source; tests/site-try.test.ts keeps it fresh).
export default async function JudgesPage() {
  // The layout already shows the waiting page; returning nothing here keeps this page out of the response data too.
  if (await isWaiting()) return null;
  const { t } = await getT();
  const md = await readFile(join(process.cwd(), "content", "judges.md"), "utf8");
  const install = config.install ? (
    <a href={config.install} className="font-semibold underline underline-offset-4">
      {t("judges.install")}
    </a>
  ) : (
    <em>{t("judges.installPending")}</em>
  );
  const note = t("judges.languageNote");
  return (
    <article className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-14">
      <h1 className="text-7xl font-bold tracking-display">{t("judges.title")}</h1>
      <p className="mt-4 max-w-prose text-lg text-muted-foreground">{t("judges.lead")}</p>
      {note && <p className="mt-2 max-w-prose text-muted-foreground">{note}</p>}
      <div className="mt-10">
        <Guide md={md} install={install} />
      </div>
    </article>
  );
}
