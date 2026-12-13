import { readFileSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { E2E_PREVIEW_TOKEN, WAITING_PORT_OFFSET } from "./tests/e2e/launch-env";

// The two views a judge uses: a phone (WebKit, iPhone 13) and a laptop (Chromium, 1440 wide).
// Tests run against the production build: `npm run build && npm run e2e`.
const PORT = Number(process.env.E2E_PORT ?? 4317);
const BASE = `http://127.0.0.1:${PORT}`;
// Late reveal (lib/launch.ts): the same build is served twice with an injected clock (KIT_NOW), one day after
// site.publicAt (the full site: every older spec) and one day before (the waiting page: tests/e2e/launch.spec.ts).
const WAITING_PORT = PORT + WAITING_PORT_OFFSET;
const publicAt = Date.parse(JSON.parse(readFileSync("kit.config.json", "utf8")).site.publicAt);
const DAY = 86_400_000;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [
    { name: "webkit-iphone13", use: { ...devices["iPhone 13"] } },
    { name: "chromium-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: `npm run start -- -p ${PORT} -H 127.0.0.1`,
      url: BASE,
      env: { KIT_NOW: new Date(publicAt + DAY).toISOString() },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run start -- -p ${WAITING_PORT} -H 127.0.0.1`,
      url: `http://127.0.0.1:${WAITING_PORT}/robots.txt`,
      env: { KIT_NOW: new Date(publicAt - DAY).toISOString(), PREVIEW_TOKEN: E2E_PREVIEW_TOKEN },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
