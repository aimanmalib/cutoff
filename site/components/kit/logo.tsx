import { cn } from "cn";
import icon from "@/app/icon.svg";
import { config } from "@/lib/config";

/**
 * The mark: four map pixels, one flagged (Cutoff counts plots pixel by pixel). It is the real asset file app/icon.svg, generated from the tokens
 * (`npm run tokens`), so the favicon and the logo cannot drift apart. To rebrand, change the two shapes in scripts/tokens.mjs.
 * It is also the page's one guaranteed image: the house visual floor fails a first screen with no image, canvas or video.
 */
export function Mark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a 300-byte SVG; next/image would add a loader for nothing
  return <img src={icon.src} alt="" aria-hidden="true" width={24} height={24} className={cn("size-6", className)} />;
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xl font-bold tracking-display", className)}>
      <Mark />
      {config.name}
    </span>
  );
}
