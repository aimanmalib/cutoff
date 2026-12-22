import type { ReactNode } from "react";
import { siteHref } from "@/lib/guide-docs";

// A small renderer for docs/JUDGES.md (copied to content/judges.md by scripts/jana-laman.mjs): headings, paragraphs,
// ordered and unordered lists, tables, **bold**, *italic*, `code`, [links](url) (a repository document listed in
// data/guide-docs.json links to its /judges page). HTML comments are dropped, except the
// install-link region (`<!-- install-link -->[link](url)<!-- /install-link -->`, or the bare opening marker), which becomes
// `install`, so the site shows the link from kit.config.json while the repository copy stays readable on its own.

type Block =
  | { kind: "h"; level: number; text: string }
  | { kind: "p"; text: string }
  | { kind: "ol" | "ul"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] };

const INSTALL = /<!--\s*install-link\b[^>]*-->(?:[^<]*?<!--\s*\/install-link\s*-->)?/;
const COMMENT = /<!--[\s\S]*?-->/g;

export function parseGuide(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.split("\n");
  let i = 0;
  const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim() || /^<!--.*-->$/.test(line.trim())) {
      i++;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      blocks.push({ kind: "h", level: h[1]!.length, text: h[2]! });
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.startsWith("|")) rows.push(cells(lines[i++]!));
      blocks.push({ kind: "table", head: rows[0] ?? [], rows: rows.slice(2) });
      continue;
    }
    const list = /^(\d+\.|[-*])\s+/.exec(line);
    if (list) {
      const kind = list[1]!.endsWith(".") ? "ol" : "ul";
      const items: string[] = [];
      while (i < lines.length && lines[i]!.trim()) {
        const l = lines[i]!;
        const m = /^(\d+\.|[-*])\s+(.*)$/.exec(l);
        if (m) items.push(m[2]!);
        else items[items.length - 1] += ` ${l.trim()}`;
        i++;
      }
      blocks.push({ kind, items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() && !/^(#|\||\d+\.\s|[-*]\s)/.test(lines[i]!)) para.push(lines[i++]!.trim());
    blocks.push({ kind: "p", text: para.join(" ") });
  }
  return blocks;
}

function inline(text: string, install: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  const parts = text.split(INSTALL);
  parts.forEach((part, n) => {
    if (n > 0) out.push(<span key={`install${n}`}>{install}</span>);
    const clean = part.replace(COMMENT, "");
    const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    let last = 0;
    for (const m of clean.matchAll(re)) {
      if (m.index! > last) out.push(clean.slice(last, m.index));
      const tok = m[0];
      const key = `${n}-${m.index}`;
      if (tok.startsWith("**")) out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
      else if (tok.startsWith("`")) out.push(<code key={key} className="font-mono text-sm wrap-anywhere">{tok.slice(1, -1)}</code>);
      else if (tok.startsWith("[")) {
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok)!;
        out.push(<a key={key} href={siteHref(link[2]!)} className="underline underline-offset-4">{link[1]}</a>);
      } else out.push(<em key={key}>{tok.slice(1, -1)}</em>);
      last = m.index! + tok.length;
    }
    if (last < clean.length) out.push(clean.slice(last));
  });
  return out;
}

export function Guide({ md, install }: { md: string; install: ReactNode }) {
  const blocks = parseGuide(md);
  return (
    <div className="flex flex-col gap-4 wrap-break-word">
      {blocks.map((b, k) => {
        if (b.kind === "h" && b.level === 1) return null; // the page prints its own h1
        if (b.kind === "h") return <h2 key={k} className="mt-8 text-3xl font-bold tracking-display">{inline(b.text, install)}</h2>;
        if (b.kind === "p") return <p key={k} className="max-w-prose">{inline(b.text, install)}</p>;
        if (b.kind !== "table") {
          const List = b.kind;
          return (
            <List key={k} className={`flex max-w-prose flex-col gap-3 pl-6 ${b.kind === "ol" ? "list-decimal" : "list-disc"}`}>
              {b.items.map((item, n) => (
                <li key={n}>{inline(item, install)}</li>
              ))}
            </List>
          );
        }
        return (
          <div key={k} className="max-w-full overflow-x-auto" tabIndex={0}>
            <table className="w-full min-w-form border-collapse text-left text-sm">
              <thead>
                <tr>
                  {b.head.map((c, n) => (
                    <th key={n} className="border-b border-foreground py-2 pr-4 font-semibold">{inline(c, install)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((c, n) => (
                      <td key={n} className="border-b py-2 pr-4 align-top">{inline(c, install)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
