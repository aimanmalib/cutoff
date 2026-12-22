// «Related work»: the work items around this shipment as Teamwork Graph sees them (resolver `shipment.related`,
// src/graph/related.ts, PELAN R2). Sits under «Create follow-up tasks» because the sub-tasks that button creates come back
// here. Read only; asks again whenever the panel reloads after an action. A Teamwork Graph failure stays in this section.
import { useCallback, useEffect, useState } from 'react';
import Button from '@atlaskit/button/new';
import Lozenge from '@atlaskit/lozenge';
import { router } from '@forge/bridge';
import type { PanelState } from '../../../src/shipment-api.js';
import type { RelatedItem, RelatedState } from '../../../src/graph/related.js';
import { call, messageOf } from '../../shared/src/call.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';

/** Jira's own status colours: to do = grey, in progress = blue, done = green. */
const APPEARANCE = { new: 'default', indeterminate: 'inprogress', done: 'success' } as const;

export function RelatedWork({ s, lang, state }: { s: Strings; lang: string; state: PanelState }) {
  const t = s.panel.related;
  const [reply, setReply] = useState<RelatedState | null>(null);
  const [busy, setBusy] = useState(false);
  const key = state.issueKey ?? '';

  const ask = useCallback(async () => {
    setBusy(true);
    try {
      setReply(await call<RelatedState>('shipment.related'));
    } catch (err) {
      setReply({ state: 'unavailable', issueKey: null, error: messageOf(err) });
    }
    setBusy(false);
  }, []);
  // `state` changes after every panel action (sub-tasks created, set linked), so the list follows them.
  useEffect(() => void ask(), [ask, state]);

  const groups = reply?.state === 'ok' ? reply.groups.filter((g) => g.items.length > 0 || (g.fromProject?.notRead.length ?? 0) > 0) : [];
  const label = (g: string) => (t.groups as Record<string, string>)[g] ?? g;
  const missing = reply?.state === 'ok' ? reply.groups.filter((g) => g.incomplete) : [];
  // Groups Teamwork Graph does not offer on this site (N1j): named as such, never called «no work items».
  const notOffered = reply?.state === 'ok' ? reply.groups.filter((g) => g.unsupported && g.items.length === 0) : [];
  const list = (words: string[]) => new Intl.ListFormat(lang, { type: 'unit' }).format(words);
  const names = (of: { key: string }[]) => list(of.map((g) => label(g.key)));
  // The hierarchy query is not offered but the project's list was read (V11): say so for the groups it cannot stand in for.
  const partly = notOffered.length > 0 && groups.some((g) => g.fromProject);
  const num = new Intl.NumberFormat(lang);
  return (
    <section className="cutoff-related" aria-labelledby="cutoff-related-h" aria-busy={busy} data-testid="related-work">
      <div className="cutoff-related-head">
        <h3 id="cutoff-related-h" className="cutoff-subhead">
          {t.heading}
        </h3>
        <Button appearance="subtle" spacing="compact" isDisabled={busy} onClick={() => void ask()}>
          {t.refresh}
        </Button>
      </div>
      {!reply ? (
        <p className="cutoff-hint" role="status">
          {t.loading}
        </p>
      ) : reply.state === 'unavailable' ? (
        <p className="cutoff-hint" role="status" data-testid="related-unavailable">
          {fill(t.unavailable, { error: reply.error })}
        </p>
      ) : groups.length === 0 ? (
        missing.length === 0 &&
        (notOffered.length > 0 ? (
          <p className="cutoff-hint" role="status" data-testid="related-not-offered">
            {fill(t.notOffered, { groups: names(notOffered) })}
          </p>
        ) : (
          <p className="cutoff-hint" data-testid="related-empty">
            {fill(t.empty, { key })}
          </p>
        ))
      ) : (
        <>
          <p className="cutoff-hint">{fill(t.source, { key })}</p>
          {groups.map((g) => (
            <div key={g.key} className="cutoff-related-group">
              <h4 className="cutoff-related-label">{label(g.key)}</h4>
              {g.items.length > 0 && (
                <ul className="cutoff-rows" data-testid={`related-${g.key}`}>
                  {g.items.map((item) => (
                    <Row key={item.key} s={s} item={item} />
                  ))}
                </ul>
              )}
              {g.fromProject && g.items.length > 0 && <p className="cutoff-hint">{t.fromProject}</p>}
              {g.fromProject && g.fromProject.notRead.length > 0 && (
                <p className="cutoff-hint" role="status" data-testid="related-not-read">
                  {fill(t.notRead, { count: num.format(g.fromProject.first), keys: list(g.fromProject.notRead) })}
                </p>
              )}
              {g.more && <p className="cutoff-hint">{fill(t.more, { count: num.format(g.items.length) })}</p>}
            </div>
          ))}
          {partly && (
            <p className="cutoff-hint" data-testid="related-partly">
              {fill(t.notOffered, { groups: names(notOffered) })}
            </p>
          )}
        </>
      )}
      {missing.length > 0 && (
        <p className="cutoff-hint" role="status" data-testid="related-incomplete">
          {fill(t.incomplete, { groups: names(missing) })}
        </p>
      )}
    </section>
  );
}

function Row({ s, item }: { s: Strings; item: RelatedItem }) {
  const path = `/browse/${item.key}`;
  return (
    <li className="cutoff-related-row">
      <a
        href={path}
        className="cutoff-mono cutoff-related-key"
        aria-label={fill(s.panel.related.open, { key: item.key })}
        onClick={(e) => (e.preventDefault(), void router.navigate(path))}
      >
        {item.key}
      </a>
      <span className="cutoff-related-summary">{item.summary}</span>
      <Lozenge appearance={item.category ? APPEARANCE[item.category] : 'default'}>{item.status ?? s.panel.related.noStatus}</Lozenge>
    </li>
  );
}
