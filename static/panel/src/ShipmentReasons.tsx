// Every reason behind the shipment decision: the plot, the check (with its source), who acts, and the action that clears
// it. Check reasons reuse the page's Reason row; screening and evidence reasons have their own sentence.
import { useState, type FormEvent } from 'react';
import Button from '@atlaskit/button/new';
import type { DecisionReason } from '../../../engine/index.js';
import sources from '../../../config/sources.json' with { type: 'json' };
import { citer } from '../../../engine/run.js';
import type { PanelState } from '../../../src/shipment-api.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';
import { Citations, OutcomeLozenge, Reason } from '../../page/src/Results.js';
import { whoLabel } from '../../shared/src/who.js';
import type { Act } from './Panel.js';

// Citations without the boundary data that engine/bundled.ts pulls in (the panel never runs the checks).
const citeFinding = citer(sources);
/** Sources for the reasons that are not geometry checks (config/sources.json → reasons). */
const reasonSources = sources.reasons as unknown as Record<string, { basis: string; cite: Parameters<typeof Citations>[0]['cite'] }>;

/** The one-sentence form of a reason, for the verdict line. */
export function reasonSentence(s: Strings, r: DecisionReason): string {
  const where = r.plotLabel ?? r.setLabel;
  if (r.code === 'check' && r.check && r.reason) {
    const node = (s.checks as unknown as Record<string, Record<string, { reason?: string }>>)[r.check]?.[r.reason];
    const text = node?.reason ? fill(node.reason, r.params ?? {}) : `${r.check} ${r.reason}`;
    return where ? `${where}: ${text}` : text;
  }
  const text = fill(s.panel.reason[r.code as Exclude<DecisionReason['code'], 'check'>], r.params ?? {});
  return where && r.code !== 'noLink' ? `${where}: ${text}` : text;
}

interface Props {
  s: Strings;
  lang: string;
  state: PanelState;
  accountId: string | null;
  selected: string | null;
  onSelect: (plotId: string) => void;
  act: Act;
}

export function ShipmentReasons({ s, lang, state, accountId, selected, onSelect, act }: Props) {
  return (
    <section aria-labelledby="cutoff-reasons-h">
      <h3 id="cutoff-reasons-h" className="cutoff-subhead">
        {s.panel.reasonsHeading}
      </h3>
      <ul className="cutoff-reasons cutoff-reasons-ruled">
        {state.decision.reasons.map((r, i) => {
          const actor = <span className="cutoff-actor">{s.panel.actor[r.actor]}</span>;
          const context = (
            <p className="cutoff-reason-where">
              <span className="cutoff-mono">{r.plotLabel ?? s.panel.fileLevel}</span>
              {r.setLabel && <span className="cutoff-hint"> {r.setLabel}</span>}
            </p>
          );
          const actions = (
            <div className="cutoff-reason-actions">
              {r.plotId && r.plotId !== selected && (
                <Button appearance="subtle" spacing="compact" onClick={() => onSelect(r.plotId!)}>
                  {s.panel.map.pick}
                </Button>
              )}
              {r.code === 'forestNoEvidence' && r.plotId && <EvidenceForm s={s} plotId={r.plotId} act={act} />}
            </div>
          );
          if (r.code === 'check' && r.check && r.reason) {
            const result = citeFinding({ check: r.check, outcome: r.outcome, reason: r.reason, params: r.params ?? {} });
            return (
              <Reason key={i} s={s} r={result} aside={actor} context={context}>
                {actions}
              </Reason>
            );
          }
          return (
            <li key={i} className="cutoff-reason">
              <div className="cutoff-reason-head">
                <OutcomeLozenge s={s} outcome={r.outcome} />
                {actor}
              </div>
              {r.code !== 'noLink' && context}
              <p>{fill(s.panel.reason[r.code as Exclude<DecisionReason['code'], 'check'>], r.params ?? {})}</p>
              {reasonSources[r.code] && <Citations s={s} basis={reasonSources[r.code]!.basis} cite={reasonSources[r.code]!.cite} />}
              {actions}
            </li>
          );
        })}
      </ul>
      <EvidenceList s={s} lang={lang} state={state} accountId={accountId} />
    </section>
  );
}

function EvidenceForm({ s, plotId, act }: { s: Strings; plotId: string; act: Act }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const id = `cutoff-evidence-${plotId}`;
  if (!open)
    return (
      <Button spacing="compact" onClick={() => setOpen(true)}>
        {s.panel.evidence.open}
      </Button>
    );
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await act('shipment.evidence', { plotId, note }, s.panel.evidence.saved);
    setBusy(false);
    if (ok) setOpen(false);
  };
  return (
    <form className="cutoff-form cutoff-evidence" onSubmit={(e) => void submit(e)}>
      <fieldset>
        <label htmlFor={id}>{s.panel.evidence.label}</label>
        <textarea id={id} value={note} required maxLength={2000} rows={3} aria-describedby={`${id}-hint`} onChange={(e) => setNote(e.target.value)} />
        <p id={`${id}-hint`} className="cutoff-hint">
          {s.panel.evidence.hint}
        </p>
      </fieldset>
      <div className="cutoff-buttons">
        <Button type="submit" appearance="primary" isDisabled={busy || note.trim() === ''}>
          {s.panel.evidence.save}
        </Button>
        <Button appearance="subtle" onClick={() => setOpen(false)}>
          {s.panel.evidence.cancel}
        </Button>
      </div>
    </form>
  );
}

/** Evidence already recorded: who reviewed which plot, when (PRD §5.2 Evidence). */
function EvidenceList({ s, lang, state, accountId }: { s: Strings; lang: string; state: PanelState; accountId: string | null }) {
  const rows = state.plots.flatMap((p) => p.evidence.map((e) => ({ plot: p.label, ...e })));
  if (rows.length === 0) return null;
  return (
    <ul className="cutoff-evidence-list" data-testid="evidence-list">
      {rows.map((e, i) => (
        <li key={i}>
          <span className="cutoff-mono">{e.plot}</span> {e.note}
          <span className="cutoff-hint"> {fill(s.panel.evidence.by, { who: whoLabel(e.reviewer, state.names, accountId, { you: s.panel.evidence.you, unknown: s.panel.history.unknown }), at: new Date(e.at).toLocaleString(lang) })}</span>
        </li>
      ))}
    </ul>
  );
}
