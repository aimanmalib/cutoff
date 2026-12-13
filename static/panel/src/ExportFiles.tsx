// «Export» (PRD §4.1.5, PELAN C8): pages the linked plots with their geometry from resolver `shipment.export`, builds one
// clean GeoJSON file per country of production (engine/export.ts) and the evidence summary (summary.ts), then offers
// each as a download link and the summary for printing. Nothing leaves Jira: the user uploads the files themselves.
import { useEffect, useRef, useState } from 'react';
import Button from '@atlaskit/button/new';
import rules from '../../../config/rules.json' with { type: 'json' };
import { buildExport, exportRules, type ExportPlot, type ExportResult, type ExportSet, type Finding } from '../../../engine/index.js';
import type { ExportPage, PanelState } from '../../../src/shipment-api.js';
import { call, messageOf } from '../../shared/src/call.js';
import { whoLabel } from '../../shared/src/who.js';
import { fill } from '../../page/src/model.js';
import { checkText, type Strings } from '../../page/src/i18n.js';
import { reasonSentence } from './ShipmentReasons.js';
import { evidenceSummary } from './summary.js';

const RULES = exportRules(rules);

interface Ready {
  result: ExportResult;
  links: { name: string; url: string; country: string; plots: number; suppliers: readonly string[] }[];
  summary: { name: string; url: string; html: string };
}

const blobUrl = (text: string, type: string) => URL.createObjectURL(new Blob([text], { type }));

export function ExportFiles({ s, lang, state, accountId, onDone }: { s: Strings; lang: string; state: PanelState; accountId: string | null; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const t = s.panel.export;
  const num = new Intl.NumberFormat(lang);

  useEffect(
    () => () => {
      if (ready) for (const url of [...ready.links.map((l) => l.url), ready.summary.url]) URL.revokeObjectURL(url);
    },
    [ready],
  );

  const run = async () => {
    setStatus(null);
    setBusy(fill(t.busy, { done: 0, total: 1 }));
    try {
      let sets: ExportSet[] = [];
      const plots: ExportPlot[] = [];
      for (let page = 0, pages = 1; page < pages; page += 1) {
        const reply = await call<ExportPage>('shipment.export', { page });
        sets = reply.sets;
        pages = reply.pages;
        plots.push(...reply.plots);
        setBusy(fill(t.busy, { done: page + 1, total: pages }));
      }
      const key = state.issueKey ?? 'shipment';
      const result = buildExport(key, sets, plots, RULES);
      const html = evidenceSummary({
        s,
        lang,
        key,
        at: new Date(),
        state,
        result,
        reasonText: (r) => reasonSentence(s, r),
        findingText: (f: Finding) => checkText(s, f.check, f.reason, 'reason', f.params) ?? `${f.check} ${f.reason}`,
        who: (id) => whoLabel(id, state.names, accountId, { you: s.panel.evidence.you, unknown: s.panel.history.unknown }),
      });
      setReady({
        result,
        links: result.files.map((f) => ({ name: f.name, url: blobUrl(f.text, 'application/geo+json'), country: f.country, plots: f.plots, suppliers: f.suppliers })),
        summary: { name: rules.export.summaryName.replaceAll('{key}', key), url: blobUrl(html, 'text/html'), html },
      });
      const count = result.files.length;
      setStatus({ text: count === 0 ? t.none : count === 1 ? t.doneOne : fill(t.doneMany, { count }), error: false });
      await onDone();
    } catch (err) {
      setStatus({ text: fill(t.failed, { error: messageOf(err) }), error: true });
    } finally {
      setBusy(null);
    }
  };

  const print = () => {
    const f = frame.current;
    if (!f || !ready) return;
    f.onload = () => f.contentWindow?.print();
    f.srcdoc = ready.summary.html;
  };

  return (
    <section aria-labelledby="cutoff-export-h" className="cutoff-export" data-testid="export">
      <h3 id="cutoff-export-h" className="cutoff-subhead">
        {t.heading}
      </h3>
      <p className="cutoff-hint">{state.linked.length === 0 ? t.noSets : t.intro}</p>
      {state.linked.length > 0 && state.decision.outcome !== 'complete' && <p className="cutoff-hint">{fill(t.notComplete, { outcome: s.panel.outcome[state.decision.outcome] })}</p>}
      <div className="cutoff-buttons">
        <Button onClick={() => void run()} isDisabled={busy !== null || state.linked.length === 0}>
          {t.button}
        </Button>
      </div>
      {(busy || status) && (
        <p className={status?.error ? 'cutoff-error' : 'cutoff-hint'} role="status" data-testid="export-status">
          {busy ?? status?.text}
        </p>
      )}
      {ready && !busy && (
        <>
          {ready.links.length > 0 && (
            <ul className="cutoff-files" data-testid="export-files">
              {ready.links.map((l) => (
                <li key={l.name}>
                  <a href={l.url} download={l.name} className="cutoff-file-name">
                    {l.name}
                  </a>
                  <span className="cutoff-hint">{fill(t.file, { plots: num.format(l.plots), suppliers: l.suppliers.join(', ') })}</span>
                </li>
              ))}
            </ul>
          )}
          {ready.result.omitted.length > 0 && <p className="cutoff-hint">{fill(t.omittedHeading, { count: num.format(ready.result.omitted.length) })}</p>}
          <div className="cutoff-buttons cutoff-export-summary">
            <Button onClick={print}>
              {t.print}
            </Button>
            <a href={ready.summary.url} download={ready.summary.name}>
              {t.summaryDownload}
            </a>
          </div>
          <iframe ref={frame} title={t.print} className="cutoff-print-frame" aria-hidden="true" tabIndex={-1} />
        </>
      )}
    </section>
  );
}
