// Preview stand-in for @forge/bridge (npm run pratonton, e2e). Swapped in by scripts/pratonton.mjs only — never in a
// Forge build. It applies the same ADS token themes Jira injects and sends invoke() to the preview server, which runs the
// real resolver code (src/page-api.ts) against a recorded JRC tile. URL switches: ?lang=ms, ?theme=dark, ?wms=down.
import light from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-light.js';
import dark from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-dark.js';
import typography from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-typography.js';
import spacing from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-spacing.js';
import shape from '@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-shape.js';

const param = (name: string): string | null => new URLSearchParams(location.search).get(name);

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
  async getContext(): Promise<{ locale: string; moduleKey: string }> {
    return { locale: param('lang') === 'ms' ? 'ms-MY' : 'en-US', moduleKey: 'cutoff-page' };
  },
};

export async function invoke<T>(functionKey: string, payload?: Record<string, unknown>): Promise<T> {
  const res = await fetch('/__invoke', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-pratonton-wms': param('wms') ?? 'up' },
    body: JSON.stringify({ functionKey, payload }),
  });
  if (!res.ok) throw new Error(`invoke ${functionKey}: HTTP ${res.status}`);
  return (await res.json()) as T;
}
