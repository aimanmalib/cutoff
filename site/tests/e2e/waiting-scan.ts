// What a visitor without the preview cookie can read before the reveal: the HTML, the page data, and every script they
// name, followed through the scripts those scripts name. Used by launch.spec.ts (the build) and scripts/check-preview.mjs
// (the live host). No imports: node loads this file directly.
type Tree = { [key: string]: unknown };
export type Fetch = (url: string, headers: Record<string, string>) => Promise<{ status: number; body: string }>;

const PAGES = ["/", "/try", "/judges"];
/** Texts the waiting page, or the "page not found" view every response carries, shows to everyone. */
const OPEN_KEYS = ["launch", "nav", "notFound"];
const MIN_LENGTH = 20; // shorter pieces are ordinary words that library code may contain
const SCRIPT = /static\/chunks\/[\w.~-]+\.js/g;

const leaves = (node: unknown): string[] =>
  typeof node === "string" ? [node] : node && typeof node === "object" ? Object.values(node).flatMap(leaves) : [];
/** Longest run that looks the same in JSON, in a script and in HTML: no quote, escape, placeholder or accent. */
const plain = (text: string) =>
  text.split(/\{\w+\}|["'&<>\\`]|[^\x20-\x7e]/).map((s) => s.trim()).sort((a, b) => b.length - a.length)[0] ?? "";

/** Every text of the closed site, in every language, the checker data and the demo video link. */
export function closedTexts(input: { messages: Tree[]; checker: unknown; open: unknown; video: string }): string[] {
  const open = [...input.messages.flatMap((m) => OPEN_KEYS.flatMap((k) => leaves(m[k]))), ...leaves(input.open)].join("\n");
  const closed = input.messages.flatMap((m) => Object.entries(m).filter(([k]) => !OPEN_KEYS.includes(k)).flatMap(([, v]) => leaves(v)));
  const texts = [...closed, ...leaves(input.checker)].map(plain).filter((s) => s.length >= MIN_LENGTH && !open.includes(s));
  return [...new Set([...texts, ...(input.video ? [input.video, input.video.split("/").pop()!] : [])])];
}

export async function scanWaiting(base: string, get: Fetch, closed: string[]) {
  const leaks: string[] = [];
  const read = async (what: string, url: string, headers: Record<string, string> = {}) => {
    const { status, body } = await get(url, headers);
    if (status !== 200) leaks.push(`${what}: http ${status}`);
    const hits = closed.filter((text) => body.includes(text));
    if (hits.length) leaks.push(`${what}: ${hits.length} closed texts, first "${hits[0]!.slice(0, 60)}"`);
    return body.match(SCRIPT) ?? [];
  };
  const queue: string[] = [];
  for (const path of PAGES) {
    queue.push(...(await read(path, base + path)));
    queue.push(...(await read(`${path} (page data)`, base + path, { RSC: "1" })));
  }
  const scripts = new Set<string>();
  for (let next = queue.shift(); next; next = queue.shift()) {
    if (scripts.has(next)) continue;
    scripts.add(next);
    queue.push(...(await read(next, `${base}/_next/${next}`)));
  }
  return { leaks, scripts: scripts.size };
}
