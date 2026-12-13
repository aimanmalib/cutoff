import { cn } from "cn";
import type { ShipmentOutcome } from "@/lib/engine";

/**
 * The three answers never rely on colour alone: a filled disc (complete), a triangle (needs review), a cross (blocked).
 * Drawn here in currentColor; only Blocked takes the accent.
 */
export function VerdictMark({ outcome, className }: { outcome: ShipmentOutcome; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-6 shrink-0", outcome === "blocked" && "text-primary", className)}>
      {outcome === "complete" && <circle cx="12" cy="12" r="9" fill="currentColor" />}
      {outcome === "review" && <path d="M12 3 22 20H2Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />}
      {outcome === "blocked" && <path d="M5 5 19 19M19 5 5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}
