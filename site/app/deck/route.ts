import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isWaiting } from "@/lib/gate";

// The slides (docs/deck.pdf, copied to content/deck.pdf by scripts/jana-laman.mjs). Served only once the site is open
// (or in preview): before site.publicAt this path answers 404 like any unknown page. No dot in the path, so proxy.ts runs.
export async function GET() {
  if (await isWaiting()) return new Response("Not found", { status: 404 });
  const pdf = await readFile(join(process.cwd(), "content", "deck.pdf"));
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="cutoff-deck.pdf"' },
  });
}
