// E2E of the Cutoff page in the preview (scripts/pratonton.mjs): real engine + real resolver code, recorded JRC tile.
// WebKit on iPhone 13 (the owner's phone browser) and Chromium at 1440 px. Run: npm run e2e (from the repo root).
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PRATONTON_PORT ?? 4320);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: '../../test-results/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: 'node scripts/pratonton.mjs',
    cwd: '../..',
    env: { PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}/`,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'webkit-iphone13', use: { ...devices['iPhone 13'] } },
    { name: 'chromium-1440', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
  ],
});
