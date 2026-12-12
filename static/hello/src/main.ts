// P0 placeholder panel: proves the Custom UI resource loads and the resolver answers inside Jira.
import { invoke, view } from '@forge/bridge';
import en from '../../../locales/en.json' with { type: 'json' };
import ms from '../../../locales/ms.json' with { type: 'json' };

type Strings = typeof en;
const catalogues: Record<string, Strings> = { en, ms };

function pick(locale: string | undefined): Strings {
  const lang = (locale ?? 'en').slice(0, 2).toLowerCase();
  return catalogues[lang] ?? en;
}

async function start(): Promise<void> {
  const root = document.getElementById('cutoff-hello');
  if (!root) return;
  await view.theme.enable().catch(() => undefined);
  const context = await view.getContext().catch(() => undefined);
  const t = pick(context?.locale);
  const title = document.createElement('p');
  title.textContent = t.panel.placeholder;
  const status = document.createElement('p');
  status.className = 'cutoff-muted';
  status.textContent = t.panel.checking;
  root.replaceChildren(title, status);
  try {
    const reply = await invoke<{ at: string }>('hello');
    const body = 'body' in reply ? reply.body : reply;
    status.textContent = t.panel.connected.replace('{at}', new Date(body.at).toLocaleTimeString(context?.locale));
  } catch {
    status.textContent = t.panel.unreachable;
  }
}

void start();
