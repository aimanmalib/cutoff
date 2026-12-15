// «Try it with sample data» on the Cutoff page (PRD §5.7, PELAN C9). Load sample creates the sample project and five
// shipment work items as the user (a project picker when they may not create projects); the strip then lists the
// shipments with the decision each panel shows, offers «Re-run live» (one plot per invoke against the live 2020 map) and
// «Remove sample» behind ONE confirmation that says exactly what goes, followed by a summary of what went.
import { router } from '@forge/bridge';
import { useCallback, useEffect, useState } from 'react';
import Button from '@atlaskit/button/new';
import type { ShipmentOutcome } from '../../../engine/index.js';
import type { SampleRemoval, SampleView } from '../../../src/sample-api.js';
import { call, messageOf } from '../../shared/src/call.js';
import { ShipmentLozenge } from '../../shared/src/ShipmentLozenge.js';
import { fill, SAMPLE_PROJECT_KEY } from './model.js';
import type { Strings } from './i18n.js';

type Phase = 'idle' | 'loading' | 'picking' | 'confirm' | 'removing' | 'rescreening';
type LoadReply = SampleView | { needProject: true; projects: { key: string; name: string }[] };

const isOutcome = (v: string): v is ShipmentOutcome => v === 'complete' || v === 'review' || v === 'blocked';

export function SampleData({ s, lang }: { s: Strings; lang: string }) {
  const t = s.sample;
  const [view, setView] = useState<SampleView | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [projects, setProjects] = useState<{ key: string; name: string }[]>([]);
  const [chosen, setChosen] = useState('');
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    call<SampleView>('sample.state').then(setView, (err) => setStatus({ text: fill(t.failed, { error: messageOf(err) }), error: true }));
  }, [t]);

  const load = useCallback(
    async (projectKey?: string) => {
      setPhase('loading');
      setStatus({ text: t.loading });
      try {
        const reply = await call<LoadReply>('sample.load', projectKey ? { projectKey } : {});
        if ('needProject' in reply) {
          setProjects(reply.projects);
          setChosen(reply.projects[0]?.key ?? '');
          setPhase('picking');
          setStatus(null);
          return;
        }
        setView(reply);
        setStatus(null);
      } catch (err) {
        setStatus({ text: fill(t.failed, { error: messageOf(err) }), error: true });
      }
      setPhase('idle');
    },
    [t],
  );

  const remove = useCallback(async () => {
    setPhase('removing');
    setStatus({ text: t.removing });
    try {
      const out = await call<SampleRemoval>('sample.remove');
      const parts = [fill(t.removed, { issues: out.issues.length, sets: out.sets, plots: out.plots, links: out.links, evidence: out.evidence })];
      if (out.project) parts.push(fill(t.removedProject, { key: out.project }));
      if (out.failed.length) parts.push(fill(t.notRemoved, { keys: out.failed.join(', ') }));
      setStatus({ text: parts.join(' '), error: out.failed.length > 0 });
      setView(await call<SampleView>('sample.state'));
    } catch (err) {
      setStatus({ text: fill(t.failed, { error: messageOf(err) }), error: true });
    }
    setPhase('idle');
  }, [t]);

  const rescreen = useCallback(async () => {
    const total = view?.rescreen ?? 0;
    setPhase('rescreening');
    let read = 0;
    try {
      for (let n = 0; n < total; n++) {
        setStatus({ text: fill(t.rescreening, { done: n + 1, total }) });
        const r = await call<{ status: string | null }>('sample.rescreen', { n });
        if (r.status === 'done') read++;
      }
      const text = [fill(t.rescreened, { done: read, total })];
      if (read < total) text.push(fill(t.rescreenKept, { count: total - read }));
      setStatus({ text: text.join(' ') });
      // The decisions and the date of the map answers may have moved with the new answers.
      setView(await call<SampleView>('sample.state'));
    } catch (err) {
      setStatus({ text: fill(t.failed, { error: messageOf(err) }), error: true });
    }
    setPhase('idle');
  }, [view, t]);

  if (!view) return status ? <p className="cutoff-error">{status.text}</p> : null;
  const busy = phase === 'loading' || phase === 'removing' || phase === 'rescreening';
  const loaded = view.loaded;
  const date = view.screenedAt ? new Date(view.screenedAt).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <section className="cutoff-sample" aria-labelledby="cutoff-sample-h" data-testid="sample">
      <div className="cutoff-sample-text">
        <h2 id="cutoff-sample-h" className="cutoff-sample-title">
          {loaded ? fill(loaded.partial ? t.partial : t.loaded, { project: loaded.projectKey }) : t.title}
        </h2>
        {loaded?.partial && <p>{t.partialLead}</p>}
        {!loaded && <p>{fill(t.lead, { shipments: view.counts.shipments, plots: view.counts.plots, suppliers: view.counts.suppliers })}</p>}
        <p className="cutoff-notice">{t.notice}</p>
      </div>

      {loaded && (
        <div className="cutoff-sample-list">
          {!loaded.partial && <p className="cutoff-hint">{t.open}</p>}
          <ul>
            {loaded.shipments.map((sh) => (
              <li key={sh.key}>
                <a href={`/browse/${sh.key}`} onClick={(e) => (e.preventDefault(), void router.navigate(`/browse/${sh.key}`))} className="cutoff-mono">
                  {sh.key}
                </a>
                <span className="cutoff-sample-summary">{sh.summary}</span>
                {isOutcome(sh.decision) && <ShipmentLozenge s={s} outcome={sh.decision} />}
              </li>
            ))}
          </ul>
          {date && !loaded.partial && <p className="cutoff-hint">{fill(t.screenedAt, { date })}</p>}
        </div>
      )}

      {phase === 'picking' && (
        <div className="cutoff-form cutoff-sample-pick">
          <p>{fill(t.pickProject, { key: SAMPLE_PROJECT_KEY })}</p>
          {projects.length === 0 ? (
            <p className="cutoff-error">{t.noProjects}</p>
          ) : (
            <>
              <label htmlFor="cutoff-sample-project">{t.pickLabel}</label>
              <select id="cutoff-sample-project" value={chosen} onChange={(e) => setChosen(e.target.value)}>
                {projects.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name} ({p.key})
                  </option>
                ))}
              </select>
              <div className="cutoff-buttons">
                <Button appearance="primary" onClick={() => void load(chosen)} isDisabled={!chosen}>
                  {t.pickLoad}
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {phase === 'confirm' && loaded && (
        <div className="cutoff-confirm" role="alertdialog" aria-labelledby="cutoff-sample-confirm-h" aria-describedby="cutoff-sample-confirm-b" data-testid="sample-confirm">
          <h3 id="cutoff-sample-confirm-h" className="cutoff-sample-title">
            {t.confirmTitle}
          </h3>
          <div id="cutoff-sample-confirm-b" className="cutoff-sample-text">
            <p>{fill(loaded.partial ? t.confirmPartial : t.confirmBody, { issues: loaded.issues.length, sets: loaded.setIds.length })}</p>
            {loaded.createdProject && <p>{fill(t.confirmProject, { key: loaded.projectKey })}</p>}
          </div>
          <div className="cutoff-buttons">
            <Button appearance="danger" onClick={() => void remove()} autoFocus>
              {t.confirm}
            </Button>
            <Button appearance="subtle" onClick={() => setPhase('idle')}>
              {t.cancel}
            </Button>
          </div>
        </div>
      )}

      {phase !== 'picking' && phase !== 'confirm' && (
        <div className="cutoff-buttons">
          {loaded ? (
            <>
              {loaded.partial && (
                <Button appearance="primary" onClick={() => void load()} isDisabled={busy}>
                  {t.load}
                </Button>
              )}
              {view.rescreen > 0 && !loaded.partial && (
                <Button onClick={() => void rescreen()} isDisabled={busy}>
                  {t.rescreen}
                </Button>
              )}
              <Button appearance="subtle" onClick={() => (setStatus(null), setPhase('confirm'))} isDisabled={busy}>
                {t.remove}
              </Button>
            </>
          ) : (
            <Button onClick={() => void load()} isDisabled={busy}>
              {t.load}
            </Button>
          )}
        </div>
      )}

      {status && (
        <p className={status.error ? 'cutoff-error' : 'cutoff-hint'} role="status" data-testid="sample-status">
          {status.text}
        </p>
      )}
    </section>
  );
}
