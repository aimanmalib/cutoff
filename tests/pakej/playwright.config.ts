// Real product captures for the judge package (deck + video, PELAN J1). Same preview as the e2e suite (scripts/pratonton.mjs:
// real engine + resolver code, recorded JRC tile, stand-in Jira). Not part of the gate: run on demand.
//   PAKEJ_KELUAR=<folder> npx playwright test -c tests/pakej/playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PRATONTON_PORT ?? 4336);

export default defineConfig({
  testDir: '.',
  testMatch: ['tangkap.spec.ts', 'draf-syot.spec.ts'],
  outputDir: '../../test-results/pakej',
  timeout: 180_000,
  workers: 1,
  reporter: 'line',
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: 'node scripts/pratonton.mjs',
    cwd: '../..',
    env: { PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}/`,
    timeout: 120_000,
    reuseExistingServer: false,
  },
  projects: [{ name: 'pakej', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 } }],
});
