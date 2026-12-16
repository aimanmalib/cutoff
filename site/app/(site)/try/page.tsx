import { Checker } from "@/components/check/checker";
import { isWaiting } from "@/lib/gate";
import { getLocale } from "@/lib/i18n-server";
import { tryDataFor } from "@/lib/try-data";

export default async function TryPage() {
  // The layout already shows the waiting page; returning nothing here keeps this page out of the response data too.
  if (await isWaiting()) return null;
  return (
    <div className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-14">
      <Checker data={tryDataFor(await getLocale())} />
    </div>
  );
}
