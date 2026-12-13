// The Cutoff page: set details + plot file on the left, results on the right. The engine runs here in the browser; each
// plot that can be screened then goes to the resolver alone (one invoke per plot, D34) while the page shows progress.
import { invoke } from '@forge/bridge';
import { useCallback, useRef, useState } from 'react';
import { worst, type Outcome } from '../../../engine/index.js';
import { checkText, EMPTY_META, fill, screenRequestOf, type Checked, type SetMeta } from './model.js';
import { SetForm } from './SetForm.js';
import { Results, type ScreenState } from './Results.js';
import type { Strings } from './i18n.js';

/** Same breakpoint as page.css .cutoff-layout (two columns from 960 px). */
const STACKED = '(max-width: 959px)';

export interface ScreenReply {
  index: number;
  result: ScreenState['result'];
  imageUrl: string | null;
  error?: string;
}

export function App({ s, lang }: { s: Strings; lang: string }) {
  const [meta, setMeta] = useState<SetMeta>(EMPTY_META);
  const [text, setText] = useState('');
  const [checked, setChecked] = useState<Checked | null>(null);
  const [screens, setScreens] = useState<ReadonlyMap<number, ScreenState>>(new Map());
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const run = useRef(0);
  const resultsRef = useRef<HTMLElement>(null);

  const put = (index: number, state: ScreenState) => setScreens((prev) => new Map(prev).set(index, state));

  const screenOne = useCallback(async (checkedNow: Checked, index: number, id: number): Promise<void> => {
    const plot = checkedNow.plots.get(index);
    const engineOutcome = checkedNow.report.plots.find((p) => p.index === index)?.outcome ?? 'blocked';
    const req = plot ? screenRequestOf(plot, engineOutcome) : null;
    if (!req) return;
    put(index, { state: 'waiting' });
    try {
      const raw = await invoke<ScreenReply>('screen', { ...req });
      const reply: ScreenReply = 'body' in raw ? (raw.body as ScreenReply) : raw;
      if (run.current !== id) return;
      if (reply.error || !reply.result) put(index, { state: 'error', error: reply.error });
      else put(index, { state: reply.result.status === 'done' ? 'done' : 'unavailable', result: reply.result, imageUrl: reply.imageUrl });
    } catch (err) {
      if (run.current === id) put(index, { state: 'error', error: String(err) });
    }
  }, []);

  const check = useCallback(async () => {
    const id = ++run.current;
    const next = checkText(text, meta);
    setChecked(next);
    setScreens(new Map());
    setSelected(next.report.plots[0]?.index ?? null);
    // One column (phone): the results sit under the form, so bring them into view.
    if (window.matchMedia(STACKED).matches) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: 'start' }));
    const queue = next.report.plots
      .filter((p) => {
        const plot = next.plots.get(p.index);
        return plot !== undefined && screenRequestOf(plot, p.outcome) !== null;
      })
      .map((p) => p.index);
    setBusy(true);
    setProgress({ done: 0, total: queue.length });
    for (const [i, index] of queue.entries()) {
      if (run.current !== id) return;
      await screenOne(next, index, id);
      setProgress({ done: i + 1, total: queue.length });
    }
    if (run.current === id) {
      setBusy(false);
      setProgress(null);
    }
  }, [text, meta, screenOne]);

  const rerun = useCallback(
    (index: number) => {
      if (checked) void screenOne(checked, index, run.current);
    },
    [checked, screenOne],
  );

  const outcomeOf = (index: number, engine: Outcome): Outcome => {
    const sc = screens.get(index);
    return sc?.result ? worst([engine, sc.result.outcome]) : engine;
  };

  return (
    <div className="cutoff-page">
      <header className="cutoff-head">
        <h1>{s.page.title}</h1>
        <p>{s.page.lead}</p>
      </header>
      <div className="cutoff-layout">
        <SetForm s={s} lang={lang} meta={meta} onMeta={setMeta} text={text} onText={setText} busy={busy} onCheck={() => void check()} />
        <section ref={resultsRef} className="cutoff-results" aria-live="polite" aria-busy={busy}>
          {progress && progress.total > 0 && (
            <p className="cutoff-progress" role="status">
              {progress.done < progress.total
                ? fill(s.page.screeningProgress, { done: progress.done + 1, total: progress.total })
                : s.page.running}
            </p>
          )}
          {checked ? (
            <Results
              s={s}
              lang={lang}
              checked={checked}
              screens={screens}
              selected={selected}
              onSelect={setSelected}
              onRerun={rerun}
              outcomeOf={outcomeOf}
            />
          ) : (
            <p className="cutoff-empty">{s.page.emptyState}</p>
          )}
        </section>
      </div>
    </div>
  );
}
