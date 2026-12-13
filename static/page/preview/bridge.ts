// Preview stand-in for @forge/bridge (npm run pratonton, e2e). Swapped in by scripts/pratonton.mjs only — never in a
// Forge build. It applies the same ADS token themes Jira injects and sends invoke() to the preview server, which runs the
// real resolver code (src/page-api.ts) against a recorded JRC tile. URL switches: ?lang=ms, ?theme=dark, ?wms=down.
import light from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-light.js';
import dark from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-dark.js';
import typography from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-typography.js';
import spacing from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-spacing.js';
import shape from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-shape.js';

const param = (name: string): string | null => new URLSearchParams(location.search).get(name);
/** Module of this preview page, as manifest.yml names it (the server builds the resolver context from it). */
const moduleKey = (): string => (location.pathname.startsWith('/panel/') ? 'cutoff-shipment-panel' : location.pathname.startsWith('/admin/') ? 'cutoff-admin' : 'cutoff-page');

export const view = {
  theme: {
    async enable(): Promise<void> {
      const mode = param('theme') === 'dark' ? 'dark' : 'light';
      const root = document.documentElement;
      root.setAttribute('data-color-mode', mode);
      root.setAttribute('data-theme', 'dark:dark light:light spacing:spacing typography:typography shape:shape');
      for (const css of [light, dark, typography, spacing, shape]) {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
      }
    },
  },
  async getContext(): Promise<{ locale: string; moduleKey: string; accountId: string }> {
    return { locale: param('lang') === 'ms' ? 'ms-MY' : 'en-US', moduleKey: moduleKey(), accountId: 'preview-user' };
  },
};

/** Jira's router: the preview records where the app asked to go (e2e reads window.__cutoffNavigated). */
export const router = {
  async navigate(url: string): Promise<void> {
    (window as unknown as { __cutoffNavigated?: string }).__cutoffNavigated = url;
  },
};

export async function invoke<T>(functionKey: string, payload?: Record<string, unknown>): Promise<T> {
  const res = await fetch('/__invoke', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-pratonton-wms': param('wms') ?? 'up', 'x-pratonton-module': moduleKey(), 'x-pratonton-issue': param('issue') ?? '10001', 'x-pratonton-site': param('site') ?? '', 'x-pratonton-cut': param('cut') ?? '' },
    body: JSON.stringify({ functionKey, payload }),
  });
  if (!res.ok) throw new Error(`invoke ${functionKey}: HTTP ${res.status}`);
  return (await res.json()) as T;
}
