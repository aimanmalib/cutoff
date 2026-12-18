import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getT } from "@/lib/i18n-server";
import { isWaiting } from "@/lib/gate";
import { slugs } from "@/lib/guide-docs";
import { Guide } from "@/components/judges/guide";

// A repository document the judges' guide links to (data/guide-docs.json), copied to content/<slug>.md by
// scripts/jana-laman.mjs. Same reading layout as /judges; its own first heading is the page title.
export const dynamicParams = false;
export const generateStaticParams = () => slugs.map((doc) => ({ doc }));

export default async function GuideDocPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!slugs.includes(doc)) notFound();
  if (await isWaiting()) return null;
  const { t } = await getT();
  const md = await readFile(join(process.cwd(), "content", `${doc}.md`), "utf8");
  const title = /^#\s+(.+)$/m.exec(md)?.[1] ?? doc;
  const note = t("judges.languageNote");
  return (
    <article className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-14">
      <Link href="/judges" prefetch={false} className="inline-flex min-h-touch items-center font-semibold underline underline-offset-4">
        {t("judges.back")}
      </Link>
      <h1 className="mt-4 text-7xl font-bold tracking-display text-balance">{title}</h1>
      {note && <p className="mt-4 max-w-prose text-muted-foreground">{note}</p>}
      <div className="mt-10">
        <Guide md={md} install={null} />
      </div>
    </article>
  );
}
