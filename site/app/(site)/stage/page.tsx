import { demo } from "@/lib/config";
import { getT } from "@/lib/i18n-server";
import { Stage } from "@/components/product/stage";

export default async function StagePage() {
  const { t } = await getT();
  const sim = demo.steps.reduce((sum, s) => sum + s.simSeconds, 0);
  const real = Math.round(demo.steps.reduce((sum, s) => sum + s.ms, 0) / 1000);
  return (
    <div className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-10">
      <Stage note={t("try.notePlaceholder")} lead={t("stage.lead", { sim, real })} />
    </div>
  );
}
