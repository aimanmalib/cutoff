// The late-reveal switch (lib/launch.ts): which answer each request gets before and after site.publicAt.
// No browser and no server: tests/e2e/launch.spec.ts covers the same two modes through a real build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decide, digest, isPublic, nowFrom, tokenFrom, MIN_TOKEN_LENGTH } from "../lib/launch.ts";

// Fixed settings, not kit.config.json: the owner may move the launch date; the rules must hold for any date.
const settings = { publicAt: "2030-01-01T00:00:00Z", previewCookie: "p", previewParam: "preview" };
const before = Date.parse("2029-12-31T23:59:59Z");
const after = Date.parse(settings.publicAt);
const token = "t".repeat(MIN_TOKEN_LENGTH);
const url = (path) => new URL(path, "http://127.0.0.1:3000");
const ask = (path, extra = {}) => decide({ url: url(path), cookie: undefined, now: before, token, settings, ...extra });

test("before publicAt every page is the waiting page", () => {
  for (const path of ["/", "/try", "/judges?x=1", "/deck"]) assert.equal(ask(path).kind, "waiting", path);
});

test("publicAt opens the site at that second, preview token or not", () => {
  assert.equal(isPublic(after - 1, settings), false);
  assert.equal(isPublic(after, settings), true);
  assert.equal(ask("/try", { now: after }).kind, "open");
  assert.equal(ask(`/try?preview=${token}`, { now: after }).kind, "open");
});

test("an unreadable publicAt keeps the site closed", () => {
  assert.equal(isPublic(Date.parse("2100-01-01T00:00:00Z"), { publicAt: "soon" }), false);
});

test("the right token grants a cookie and drops itself from the address", () => {
  const d = ask(`/try?a=1&preview=${token}`);
  assert.equal(d.kind, "grant");
  assert.equal(d.location, "/try?a=1");
  assert.equal(d.cookie, digest(token));
  assert.notEqual(d.cookie, token, "the cookie never carries the token itself");
  assert.ok(d.expires.getTime() > after, "the cookie outlives the launch");
});

test("the cookie opens previews; a wrong token or cookie does not", () => {
  assert.equal(ask("/try", { cookie: digest(token) }).kind, "preview");
  assert.equal(ask("/try", { cookie: token }).kind, "waiting");
  assert.equal(ask("/try", { cookie: digest("x".repeat(MIN_TOKEN_LENGTH)) }).kind, "waiting");
  assert.equal(ask(`/try?preview=${token}x`).kind, "waiting");
  assert.equal(ask("/try?preview=").kind, "waiting");
});

test("no token configured, or a short one: previews stay off", () => {
  assert.equal(tokenFrom({}), null);
  assert.equal(tokenFrom({ PREVIEW_TOKEN: "short" }), null);
  assert.equal(tokenFrom({ PREVIEW_TOKEN: ` ${token}\n` }), token);
  assert.equal(ask(`/try?preview=${token}`, { token: null }).kind, "waiting");
  assert.equal(ask("/try", { token: null, cookie: digest("") }).kind, "waiting");
});

test("the clock is the system clock unless KIT_NOW is a valid time", () => {
  assert.equal(nowFrom({ KIT_NOW: "2030-01-01T00:00:00Z" }), after);
  const t0 = Date.now();
  const got = nowFrom({ KIT_NOW: "not a date" });
  assert.ok(got >= t0 && got <= Date.now());
});

test("kit.config.json carries a readable launch time; the waiting page is noindex; layouts fail closed", () => {
  const kit = JSON.parse(readFileSync(new URL("../kit.config.json", import.meta.url), "utf8"));
  assert.ok(Number.isFinite(Date.parse(kit.site.publicAt)), "site.publicAt is an ISO time");
  const view = readFileSync(new URL("../components/launch/launch-view.tsx", import.meta.url), "utf8");
  assert.ok(view.includes("robots: { index: false"), "the waiting page is noindex in its own HTML");
  const gate = readFileSync(new URL("../lib/gate.ts", import.meta.url), "utf8");
  assert.match(gate, /return gate !== "open" && gate !== "preview";/, "a missing gate header means waiting");
});
