// Shared by playwright.config.ts and launch.spec.ts. Kept free of test imports so the config can load it.
/** The waiting-mode server listens on E2E_PORT + this. */
export const WAITING_PORT_OFFSET = 1;
/** Test-only preview token for the waiting-mode server; production reads deploy/preview.token (never committed). */
export const E2E_PREVIEW_TOKEN = "e2e-preview-token-not-used-in-production";
export const waitingUrl = () => `http://127.0.0.1:${Number(process.env.E2E_PORT ?? 4317) + WAITING_PORT_OFFSET}`;
