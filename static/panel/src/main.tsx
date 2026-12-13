// Cutoff shipment panel (jira:issuePanel). Tokens come from Jira through view.theme.enable(), like the Cutoff page.
import { invoke, view } from '@forge/bridge';
import { createRoot } from 'react-dom/client';
import { pick } from '../../page/src/i18n.js';
import { Panel } from './Panel.js';

async function start(): Promise<void> {
  const el = document.getElementById('cutoff-panel');
  if (!el) return;
  await view.theme.enable().catch(() => undefined);
  const context = (await view.getContext().catch(() => undefined)) as { locale?: string; accountId?: string } | undefined;
  const { lang, s } = pick(context?.locale);
  document.documentElement.lang = lang;
  // Connection proof in `forge logs` (PELAN C1, event resolver.hello); the answer is not needed.
  void invoke('hello').catch(() => undefined);
  createRoot(el).render(<Panel s={s} lang={lang} accountId={context?.accountId ?? null} />);
}

void start();
