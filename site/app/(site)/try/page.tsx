import { Checker } from "@/components/check/checker";
import { isWaiting } from "@/lib/gate";

export default async function TryPage() {
  // The layout already shows the waiting page; returning nothing here keeps this page out of the response data too.
  if (await isWaiting()) return null;
  return (
    <div className="mx-auto max-w-content px-5 pt-8 sm:px-8 lg:pt-14">
      <Checker />
    </div>
  );
}
