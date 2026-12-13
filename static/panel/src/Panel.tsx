// Shipment panel on a Jira work item (PELAN C7, PRD §5.5). Top to bottom (docs/REKA.md): decision lozenge + the main
// reason in one sentence → every reason (plot, check, source, who acts) → the plot on the 2020 forest map → one primary
// button «Create follow-up tasks» → the linked plot sets → «Export» (files + evidence summary) → history. All state comes from resolver `shipment.panel`.
import { useCallback, useEffect, useState } from 'react';
import Lozenge from '@atlaskit/lozenge';
import type { PanelState } from '../../../src/shipment-api.js';
import type { ShipmentOutcome } from '../../../engine/index.js';
import { call, messageOf } from '../../shared/src/call.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';
import { whoLabel } from '../../shared/src/who.js';
import { reasonSentence, ShipmentReasons } from './ShipmentReasons.js';
import { PanelMap } from './PanelMap.js';
import { FollowUps } from './FollowUps.js';
import { PlotSets } from './PlotSets.js';
import { ExportFiles } from './ExportFiles.js';

const APPEARANCE: Record<ShipmentOutcome, 'success' | 'moved' | 'removed'> = { complete: 'success', review: 'moved', blocked: 'removed' };

export function ShipmentLozenge({ s, outcome }: { s: Strings; outcome: ShipmentOutcome }) {
  return (
    <Lozenge appearance={APPEARANCE[outcome]} isBold>
      {s.panel.outcome[outcome]}
    </Lozenge>
  );
}

export interface Act {
  /** Runs a resolver call, shows `done` (or `failed` with {error}) in the status line, then reloads the panel. */
  (key: string, payload: Record<string, unknown>, done: string | ((reply: unknown) => string), failed?: string): Promise<boolean>;
}

export function Panel({ s, lang, accountId }: { s: Strings; lang: string; accountId: string | null }) {
  const [state, setState] = useState<PanelState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [plotId, setPlotId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await call<PanelState>('shipment.panel');
      setState(next);
      setLoadError(null);
      setPlotId((cur) => (cur && next.plots.some((p) => p.id === cur) ? cur : defaultPlot(next)));
    } catch (err) {
      setLoadError(messageOf(err));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const act: Act = useCallback(
    async (key, payload, done, failed) => {
      try {
        const reply = await call(key, payload);
        setStatus({ text: typeof done === 'function' ? done(reply) : done, error: false });
        await load();
        return true;
      } catch (err) {
        setStatus({ text: fill(failed ?? s.panel.errorAction, { error: messageOf(err) }), error: true });
        return false;
      }
    },
    [load, s],
  );

  if (loadError && !state) return <p className="cutoff-error">{fill(s.panel.loadError, { error: loadError })}</p>;
  if (!state) return <p className="cutoff-hint" role="status">{s.panel.loading}</p>;
  const { decision } = state;
  const first = decision.reasons[0];
  const num = new Intl.NumberFormat(lang);
  return (
    <div className="cutoff-panel">
      <header className="cutoff-verdict" data-testid="verdict">
        <ShipmentLozenge s={s} outcome={decision.outcome} />
        <p className="cutoff-verdict-line">{first ? reasonSentence(s, first) : s.panel.allClear}</p>
        {decision.plots > 0 && <p className="cutoff-hint">{fill(s.panel.counts, { plots: num.format(decision.plots), evidenced: num.format(decision.evidenced) })}</p>}
      </header>
      {status && (
        <p className={status.error ? 'cutoff-error' : 'cutoff-hint'} role="status" data-testid="panel-status">
          {status.text}
        </p>
      )}
      {decision.reasons.length > 0 && <ShipmentReasons s={s} lang={lang} state={state} accountId={accountId} selected={plotId} onSelect={setPlotId} act={act} />}
      {plotId && <PanelMap key={plotId} s={s} lang={lang} plot={state.plots.find((p) => p.id === plotId) ?? null} />}
      <FollowUps s={s} state={state} act={act} />
      <PlotSets s={s} lang={lang} state={state} act={act} />
      <ExportFiles s={s} lang={lang} state={state} accountId={accountId} onDone={load} />
      <details className="cutoff-history">
        <summary>{s.panel.history.heading}</summary>
        {state.audit.length === 0 ? (
          <p className="cutoff-hint">{s.panel.history.empty}</p>
        ) : (
          <ul>
            {state.audit.map((a, i) => (
              <li key={i}>
                {fill(s.panel.history.entry, {
                  action: (s.panel.history.action as Record<string, string>)[a.action] ?? a.action,
                  who: whoLabel(a.account, state.names, accountId, { you: s.panel.evidence.you, unknown: s.panel.history.unknown }),
                  at: new Date(a.at).toLocaleString(lang),
                })}
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}

/** The plot the map opens on: the first reason that names a plot, else the first plot. */
function defaultPlot(state: PanelState): string | null {
  return state.decision.reasons.find((r) => r.plotId)?.plotId ?? state.plots[0]?.id ?? null;
}
