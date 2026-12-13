// Cutoff page (jira:globalPage). Jira injects the Atlassian Design System tokens through view.theme.enable(), so the page
// follows the user's light or dark theme without colours of its own.
import { view } from '@forge/bridge';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { pick } from './i18n.js';

async function start(): Promise<void> {
  const el = document.getElementById('cutoff-page');
  if (!el) return;
  await view.theme.enable().catch(() => undefined);
  const context = await view.getContext().catch(() => undefined);
  const { lang, s } = pick(context?.locale);
  document.documentElement.lang = lang;
  createRoot(el).render(<App s={s} lang={lang} />);
}

void start();
