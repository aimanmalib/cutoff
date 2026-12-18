// The install line of the judges' guide: content/judges.md (copied from docs/JUDGES.md) carries the Sharing link between
// install-link markers so the repository copy reads on its own; the site swaps the whole region for the link from
// kit.config.json. Both must name the same link, and the swap must leave neither the markers nor a second link behind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const read = (file) => readFileSync(join(root, file), "utf8");
const guide = read("components/judges/guide.tsx");
const source = /const INSTALL = \/(.+)\/;\n/.exec(guide);
assert.ok(source, "guide.tsx declares const INSTALL = /…/;");
const INSTALL = new RegExp(source[1]);
const md = read("content/judges.md");
const { install } = JSON.parse(read("kit.config.json"));

test("the guide's install region names the link in kit.config.json", () => {
  const region = INSTALL.exec(md);
  assert.ok(region, "content/judges.md has an install-link marker");
  if (install) assert.ok(region[0].includes(`](${install})`), "the region links to kit.config.json install");
  else assert.ok(!region[0].includes("]("), "no link in the guide while kit.config.json install is empty");
});

test("swapping the region leaves no marker and no copy of the link", () => {
  const swapped = md.split(INSTALL).join("<install/>");
  assert.equal(swapped.match(/<install\/>/g)?.length, 1);
  assert.ok(!/install-link/.test(swapped));
  if (install) assert.ok(!swapped.includes(install));
});

test("the bare opening marker (no link yet) is still recognised", () => {
  assert.equal("a <!-- install-link: pending --> b".split(INSTALL).join("X"), "a X b");
});

// Every link of the guide must open on the site (a relative link to a repository file was a 404 on /judges, 18 Dec 2026):
// absolute https links, a site path, or a repository document listed in data/guide-docs.json whose copy is in content/.
const guideDocs = JSON.parse(read("data/guide-docs.json")).docs;
const links = (text) => [...text.replace(/<!--[\s\S]*?-->/g, " ").matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]);

export function unservedLinks(text, docs = guideDocs, exists = (f) => existsSync(join(root, f))) {
  return links(text).filter((href) => {
    if (/^https:\/\//.test(href) || href.startsWith("/")) return false;
    return !(docs[href] && exists(`content/${docs[href]}.md`));
  });
}

test("every link in the guide opens on the site", () => {
  assert.ok(links(md).length > 0, "the guide has links to check");
  assert.deepEqual(unservedLinks(md), []);
  for (const slug of Object.values(guideDocs)) assert.deepEqual(unservedLinks(read(`content/${slug}.md`)), [], `content/${slug}.md`);
});

test("a relative link to a file the site does not serve is caught", () => {
  assert.deepEqual(unservedLinks("Details: [CONNECTOR.md](CONNECTOR.md).", {}), ["CONNECTOR.md"]);
  assert.deepEqual(unservedLinks("[x](CONNECTOR.md)", { "CONNECTOR.md": "connector" }, () => false), ["CONNECTOR.md"]);
  assert.deepEqual(unservedLinks("[x](CONNECTOR.md) [y](https://a.example/) [z](/try)"), []);
});
