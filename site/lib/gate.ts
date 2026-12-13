import { headers } from "next/headers";
import { GATE_HEADER } from "@/lib/launch";

/**
 * True when this request must see the waiting page (proxy.ts decided it, lib/launch.ts holds the rules).
 * Fails closed: a page request without the header (proxy not run) is treated as waiting, never as open.
 */
export async function isWaiting(): Promise<boolean> {
  const gate = (await headers()).get(GATE_HEADER);
  return gate !== "open" && gate !== "preview";
}
