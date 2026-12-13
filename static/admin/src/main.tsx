// Cutoff settings (jira:adminPage). Same token theming as the page and the panel.
import { view } from '@forge/bridge';
import { createRoot } from 'react-dom/client';
import { pick } from '../../page/src/i18n.js';
import { Admin } from './Admin.js';

async function start(): Promise<void> {
  const el = document.getElementById('cutoff-admin');
  if (!el) return;
  await view.theme.enable().catch(() => undefined);
  const context = (await view.getContext().catch(() => undefined)) as { locale?: string; accountId?: string } | undefined;
  const { lang, s } = pick(context?.locale);
  document.documentElement.lang = lang;
  createRoot(el).render(<Admin s={s} lang={lang} accountId={context?.accountId ?? null} />);
}

void start();
