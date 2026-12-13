// Cutoff settings (jira:adminPage): the forest layer and the share of 2020 forest that needs evidence, both bounded by
// config/rules.json → admin, plus the site's recent activity (audit log). Saving is checked server-side by moduleKey.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Button from '@atlaskit/button/new';
import type { AuditRow } from '../../../src/storage/shipment-store.js';
import { call, messageOf } from '../../shared/src/call.js';
import { whoLabel } from '../../shared/src/who.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';

interface AdminState {
  settings: { layer: string; evidenceSharePct: number };
  defaults: { layer: string; evidenceSharePct: number };
  layers: string[];
  bounds: { min: number; max: number; step: number };
  audit: AuditRow[];
  names: Record<string, string>;
}

export function Admin({ s, lang, accountId }: { s: Strings; lang: string; accountId: string | null }) {
  const [state, setState] = useState<AdminState | null>(null);
  const [layer, setLayer] = useState('');
  const [pct, setPct] = useState('');
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const take = useCallback((next: AdminState) => {
    setState(next);
    setLayer(next.settings.layer);
    setPct(String(next.settings.evidenceSharePct));
  }, []);
  useEffect(() => {
    call<AdminState>('admin.state').then(take, (err: unknown) => setStatus({ text: fill(s.admin.loadError, { error: messageOf(err) }), error: true }));
  }, [take, s]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus({ text: s.admin.saving, error: false });
    try {
      take(await call<AdminState>('admin.save', { layer, evidenceSharePct: Number(pct) }));
      setStatus({ text: s.admin.saved, error: false });
    } catch (err) {
      setStatus({ text: fill(s.admin.failed, { error: messageOf(err) }), error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cutoff-admin">
      <header className="cutoff-head">
        <h1>{s.admin.title}</h1>
        <p>{s.admin.lead}</p>
      </header>
      {!state ? (
        <p className={status?.error ? 'cutoff-error' : 'cutoff-hint'} role="status">
          {status?.text ?? s.admin.loading}
        </p>
      ) : (
        <>
          <form className="cutoff-form cutoff-admin-form" onSubmit={(e) => void save(e)}>
            <fieldset>
              <label htmlFor="cutoff-admin-layer">{s.admin.layer}</label>
              <select id="cutoff-admin-layer" value={layer} aria-describedby="cutoff-admin-layer-hint" onChange={(e) => setLayer(e.target.value)}>
                {state.layers.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <p id="cutoff-admin-layer-hint" className="cutoff-hint">
                {fill(s.admin.layerHint, { layer: state.defaults.layer })}
              </p>
              <label htmlFor="cutoff-admin-pct">{s.admin.threshold}</label>
              <input
                id="cutoff-admin-pct"
                type="number"
                inputMode="decimal"
                min={state.bounds.min}
                max={state.bounds.max}
                step={state.bounds.step}
                value={pct}
                required
                aria-describedby="cutoff-admin-pct-hint"
                onChange={(e) => setPct(e.target.value)}
              />
              <p id="cutoff-admin-pct-hint" className="cutoff-hint">
                {fill(s.admin.thresholdHint, { pct: state.defaults.evidenceSharePct, min: state.bounds.min, max: state.bounds.max })}
              </p>
            </fieldset>
            <div className="cutoff-buttons">
              <Button type="submit" appearance="primary" isDisabled={busy}>
                {s.admin.save}
              </Button>
            </div>
            {status && (
              <p className={status.error ? 'cutoff-error' : 'cutoff-hint'} role="status" data-testid="admin-status">
                {status.text}
              </p>
            )}
          </form>
          <section aria-labelledby="cutoff-activity-h">
            <h2 id="cutoff-activity-h" className="cutoff-subhead">
              {s.admin.activity}
            </h2>
            {state.audit.length === 0 ? (
              <p className="cutoff-hint">{s.admin.empty}</p>
            ) : (
              <ul className="cutoff-activity">
                {state.audit.map((a, i) => (
                  <li key={i}>
                    {fill(s.admin.entry, {
                      action: (s.admin.action as Record<string, string>)[a.action] ?? a.action,
                      who: whoLabel(a.account, state.names, accountId, { you: s.panel.evidence.you, unknown: s.panel.history.unknown }),
                      at: new Date(a.at).toLocaleString(lang),
                    })}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
