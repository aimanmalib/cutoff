// «Create follow-up tasks»: the one primary button of the panel. It first shows the sub-tasks it will create (summary +
// who acts) and asks to confirm; nothing is created without that second click (PRD §5.5 «dengan pengesahan»).
// Follow-ups already present as sub-tasks (same summary) are named, not offered again (C9s).
import { useState } from 'react';
import Button from '@atlaskit/button/new';
import type { PanelState } from '../../../src/shipment-api.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';
import type { Act } from './Panel.js';

export function FollowUps({ s, state, act }: { s: Strings; state: PanelState; act: Act }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const fresh = state.tasks.filter((t) => !t.existing);
  const have = state.tasks.flatMap((t) => (t.existing ? [t.existing] : []));
  const count = fresh.length;
  if (state.tasks.length === 0) return <p className="cutoff-hint">{s.panel.tasks.none}</p>;
  const already =
    have.length > 0 ? (
      <p className="cutoff-hint" data-testid="tasks-existing">
        {fill(s.panel.tasks.existing, { key: state.issueKey ?? '', keys: have.join(', ') })}
      </p>
    ) : null;
  if (count === 0) return already;
  const create = async () => {
    setBusy(true);
    const ok = await act('shipment.tasks', {}, (reply) => fill(s.panel.tasks.created, { keys: ((reply as { keys?: string[] }).keys ?? []).join(', ') }), s.panel.tasks.failed);
    setBusy(false);
    if (ok) setConfirming(false);
  };
  if (!confirming)
    return (
      <>
        <div className="cutoff-buttons">
          <Button appearance="primary" onClick={() => setConfirming(true)}>
            {s.panel.tasks.create}
          </Button>
        </div>
        {already}
      </>
    );
  return (
    <section className="cutoff-confirm" aria-labelledby="cutoff-confirm-h" data-testid="tasks-confirm">
      <h3 id="cutoff-confirm-h" className="cutoff-subhead">
        {fill(s.panel.tasks.confirm, { count, key: state.issueKey ?? '' })}
      </h3>
      <ul>
        {fresh.map((t, i) => (
          <li key={i}>
            {t.summary}
            <span className="cutoff-hint"> {t.lines[0]}</span>
          </li>
        ))}
      </ul>
      {already}
      <div className="cutoff-buttons">
        <Button appearance="primary" isDisabled={busy} onClick={() => void create()}>
          {busy ? s.panel.tasks.creating : fill(s.panel.tasks.confirmYes, { count })}
        </Button>
        <Button appearance="subtle" isDisabled={busy} onClick={() => setConfirming(false)}>
          {s.panel.tasks.cancel}
        </Button>
      </div>
    </section>
  );
}
