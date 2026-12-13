// Plot sets linked to this shipment (ShipmentLink), and the form that links a saved set with an optional quantity.
import { useState, type FormEvent } from 'react';
import Button from '@atlaskit/button/new';
import type { PanelState } from '../../../src/shipment-api.js';
import type { SetSummary } from '../../../src/storage/shipment-store.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';
import type { Act } from './Panel.js';

const summary = (s: Strings, set: SetSummary) => fill(s.panel.sets.summary, { supplier: set.supplier, commodity: set.commodity, country: set.country });

export function PlotSets({ s, lang, state, act }: { s: Strings; lang: string; state: PanelState; act: Act }) {
  const [setId, setSetId] = useState('');
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const num = new Intl.NumberFormat(lang);
  const chosen = state.available.some((a) => a.id === setId) ? setId : (state.available[0]?.id ?? '');
  const link = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (await act('shipment.link', { setId: chosen, quantityKg: qty.trim() === '' ? null : qty }, s.panel.sets.linked)) setQty('');
    setBusy(false);
  };
  return (
    <section aria-labelledby="cutoff-sets-h">
      <h3 id="cutoff-sets-h" className="cutoff-subhead">
        {s.panel.sets.heading}
      </h3>
      {state.linked.length === 0 ? (
        <p className="cutoff-hint">{s.panel.sets.none}</p>
      ) : (
        <ul className="cutoff-rows cutoff-sets" data-testid="linked-sets">
          {state.linked.map((set) => (
            <li key={set.id} className="cutoff-set">
              <div className="cutoff-set-text">
                <p>{summary(s, set)}</p>
                <p className="cutoff-hint">
                  {[
                    fill(s.panel.sets.plots, { count: num.format(set.plotCount) }),
                    set.periodStart && set.periodEnd ? fill(s.panel.sets.period, { start: set.periodStart, end: set.periodEnd }) : null,
                    set.quantityKg !== null ? fill(s.panel.sets.kg, { kg: num.format(set.quantityKg) }) : null,
                  ]
                    .filter(Boolean)
                    .join('. ')}
                </p>
              </div>
              <Button appearance="subtle" spacing="compact" onClick={() => void act('shipment.unlink', { setId: set.id }, s.panel.sets.unlinked)}>
                {s.panel.sets.unlink}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {state.available.length === 0 ? (
        state.linked.length === 0 && <p className="cutoff-hint">{s.panel.sets.noneSaved}</p>
      ) : (
        <form className="cutoff-form cutoff-link-form" onSubmit={(e) => void link(e)}>
          <div className="cutoff-pair">
            <div>
              <label htmlFor="cutoff-link-set">{s.panel.sets.choose}</label>
              <select id="cutoff-link-set" value={chosen} onChange={(e) => setSetId(e.target.value)}>
                {state.available.map((a) => (
                  <option key={a.id} value={a.id}>
                    {`${summary(s, a)} (${fill(s.panel.sets.plots, { count: num.format(a.plotCount) })})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cutoff-link-qty">{s.panel.sets.quantity}</label>
              <input id="cutoff-link-qty" type="text" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
          </div>
          <div className="cutoff-buttons">
            <Button type="submit" isDisabled={busy || !chosen}>
              {s.panel.sets.link}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
