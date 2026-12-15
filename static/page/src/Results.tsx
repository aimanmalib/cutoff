// Right column: the selected plot (map + forest headline + what to fix), then one row per plot. Lozenges follow the ADS
// appearances docs/REKA.md assigns: Blocked = removed, Needs review = moved, pass = success.
import type { ReactNode } from 'react';
import Button from '@atlaskit/button/new';
import Lozenge from '@atlaskit/lozenge';
import SectionMessage from '@atlaskit/section-message';
import sources from '../../../config/sources.json' with { type: 'json' };
import { worst, type CheckResult, type Outcome, type PlotReport } from '../../../engine/index.js';
import { FOREST_RGB, fill, formatShare, type Checked } from './model.js';
import { checkText, checkTitle, type Strings } from './i18n.js';
import { PlotMap } from './PlotMap.js';

export interface ScreeningView {
  status: 'done' | 'unavailable';
  signal: 'forest' | 'edge' | 'none' | 'unavailable';
  outcome: Outcome;
  layer: string;
  at: string;
  bbox: { minLat: number; minLon: number; maxLat: number; maxLon: number };
  width: number;
  height: number;
  metresPerPixel: number;
  forestShare: number | null;
  centrePixel: boolean;
  assumedHa: number | null;
  cached: boolean;
  notice: string;
}

export interface ScreenState {
  state: 'waiting' | 'done' | 'unavailable' | 'error';
  result?: ScreeningView | null;
  imageUrl?: string | null;
  error?: string | undefined;
}

const APPEARANCE: Record<Outcome, 'success' | 'default' | 'new' | 'moved' | 'removed'> = {
  pass: 'success',
  note: 'default',
  warn: 'new',
  review: 'moved',
  blocked: 'removed',
};

export function OutcomeLozenge({ s, outcome }: { s: Strings; outcome: Outcome }) {
  return <Lozenge appearance={APPEARANCE[outcome]}>{s.outcome[outcome]}</Lozenge>;
}

interface Props {
  s: Strings;
  lang: string;
  checked: Checked;
  screens: ReadonlyMap<number, ScreenState>;
  selected: number | null;
  onSelect: (i: number) => void;
  onRerun: (i: number) => void;
  outcomeOf: (index: number, engine: Outcome) => Outcome;
}

export function Results({ s, lang, checked, screens, selected, onSelect, onRerun, outcomeOf }: Props) {
  const { report } = checked;
  const fileIssues = report.file.filter((r) => r.outcome !== 'pass');
  const current = report.plots.find((p) => p.index === selected) ?? report.plots[0];
  const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  return (
    <>
      <h2 className="cutoff-summary">
        <span>{fill(s.page.summary.title, { plots: report.plots.length })}</span>
        <OutcomeLozenge s={s} outcome={worst([report.outcome, ...report.plots.map((p) => outcomeOf(p.index, p.outcome))])} />
      </h2>
      {fileIssues.length > 0 && (
        <SectionMessage appearance={fileIssues.some((r) => r.outcome === 'blocked') ? 'error' : 'warning'} title={s.page.summary.file}>
          <ul className="cutoff-reasons">
            {fileIssues.map((r, i) => (
              <Reason key={i} s={s} r={r} />
            ))}
          </ul>
        </SectionMessage>
      )}
      {current && (
        <PlotFocus s={s} lang={lang} checked={checked} plot={current} screen={screens.get(current.index)} outcome={outcomeOf(current.index, current.outcome)} onRerun={onRerun} />
      )}
      {report.plots.length > 0 && (
        <div className="cutoff-plots">
          <h3 className="cutoff-subhead">{s.page.summary.plots}</h3>
          <ul className="cutoff-rows" aria-label={s.page.summary.plots}>
            <li className="cutoff-row cutoff-row-head" aria-hidden="true">
              <span>{s.page.table.plot}</span>
              <span>{s.page.table.area}</span>
              <span>{s.page.table.forest}</span>
              <span>{s.page.table.result}</span>
            </li>
            {report.plots.map((p) => (
              <li key={p.index}>
                <button
                  type="button"
                  className="cutoff-row"
                  aria-current={p.index === current?.index ? 'true' : undefined}
                  onClick={() => onSelect(p.index)}
                >
                  <span className="cutoff-row-label">{p.label}</span>
                  <span className="cutoff-mono">{p.areaHa === null ? '–' : fill(s.page.ha, { ha: num.format(p.areaHa) })}</span>
                  <span className="cutoff-mono">{forestCell(s, screens.get(p.index))}</span>
                  <span>
                    <OutcomeLozenge s={s} outcome={outcomeOf(p.index, p.outcome)} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function forestCell(s: Strings, sc: ScreenState | undefined): string {
  if (!sc) return s.page.table.notScreened;
  if (sc.state === 'waiting') return s.page.table.waiting;
  const share = sc.result?.forestShare;
  if (sc.state !== 'done' || share === null || share === undefined) return s.outcome.review;
  return `${formatShare(share)} %`;
}

function headline(s: Strings, sc: ScreenState | undefined): string {
  if (!sc) return s.page.headlineNotScreened;
  if (sc.state === 'waiting') return s.page.headlineWaiting;
  const share = sc.result?.forestShare;
  if (sc.state !== 'done' || share === null || share === undefined) return s.page.headlineUnavailable;
  return share === 0 ? s.page.headlineNone : fill(s.page.headline, { share: formatShare(share) });
}

/** No file check failed: say what is still open when the forest map is the reason the plot is not done. */
function nothingToFix(s: Strings, sc: ScreenState | undefined): string {
  if (sc?.state === 'done' && sc.result?.outcome === 'review') return s.page.detail.nothingForest;
  if (sc?.state === 'unavailable' || sc?.state === 'error') return s.page.detail.nothingUnread;
  return s.page.detail.nothing;
}

interface FocusProps {
  s: Strings;
  lang: string;
  checked: Checked;
  plot: PlotReport;
  screen: ScreenState | undefined;
  outcome: Outcome;
  onRerun: (i: number) => void;
}

function PlotFocus({ s, lang, checked, plot, screen, outcome, onRerun }: FocusProps) {
  const geometry = checked.plots.get(plot.index);
  const issues = plot.results.filter((r) => r.outcome !== 'pass');
  const passed = plot.results.filter((r) => r.outcome === 'pass');
  const r = screen?.result;
  const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  return (
    <article className="cutoff-focus" aria-labelledby="cutoff-focus-title">
      <div className="cutoff-focus-map">
        {geometry && <PlotMap plot={geometry} screen={screen} label={fill(s.page.map.label, { label: plot.label })} />}
        <p className="cutoff-legend">
          <span className="cutoff-swatch" style={{ background: FOREST_RGB }} aria-hidden="true" />
          {s.page.map.legendForest}
          <span className="cutoff-swatch cutoff-swatch-plot" aria-hidden="true" />
          {s.page.map.legendPlot}
        </p>
      </div>
      <div className="cutoff-focus-text">
        <h3 id="cutoff-focus-title" className="cutoff-focus-title">
          <span>{fill(s.page.detail.title, { label: plot.label })}</span>
          <OutcomeLozenge s={s} outcome={outcome} />
        </h3>
        <p className="cutoff-headline" data-testid="forest-headline">
          {headline(s, screen)}
        </p>
        {r && (
          <>
            {r.status === 'done' && <p className="cutoff-source">{fill(s.page.source, { m: num.format(r.metresPerPixel) })}</p>}
            {r.status === 'done' && <p>{fill(s.screening.signal[r.signal], { share: formatShare(r.forestShare ?? 0) })}</p>}
            {r.assumedHa !== null && <p className="cutoff-hint">{fill(s.screening.assumedBuffer, { ha: num.format(r.assumedHa) })}</p>}
            {r.centrePixel && <p className="cutoff-hint">{s.screening.centrePixel}</p>}
            {r.cached && <p className="cutoff-hint">{fill(s.screening.cached, { at: new Date(r.at).toLocaleString(lang) })}</p>}
            <p className="cutoff-notice">{r.notice}</p>
          </>
        )}
        {(screen?.state === 'unavailable' || screen?.state === 'error') && (
          <>
            {screen.state === 'error' && <p className="cutoff-error">{fill(s.page.errors.invoke, { label: plot.label })}</p>}
            <Button onClick={() => onRerun(plot.index)}>{s.screening.rerun}</Button>
          </>
        )}
        <h4 className="cutoff-subhead">{s.page.detail.reasons}</h4>
        {issues.length === 0 ? (
          <p data-testid="nothing-to-fix">{nothingToFix(s, screen)}</p>
        ) : (
          <ul className="cutoff-reasons">
            {issues.map((res, i) => (
              <Reason key={i} s={s} r={res} />
            ))}
          </ul>
        )}
        {passed.length > 0 && (
          <details className="cutoff-passed">
            <summary>{fill(s.page.detail.passed, { count: passed.length })}</summary>
            <ul className="cutoff-reasons">
              {passed.map((res, i) => (
                <Reason key={i} s={s} r={res} />
              ))}
            </ul>
          </details>
        )}
        <p className="cutoff-attribution">{s.page.attribution}</p>
      </div>
    </article>
  );
}

const documents = sources.documents as Record<string, { title: string; short: string; url: string }>;

/** One check result with its fix and citation. The shipment panel adds who acts (aside), the plot (context) and actions. */
export function Reason({ s, r, aside, context, children }: { s: Strings; r: CheckResult; aside?: ReactNode; context?: ReactNode; children?: ReactNode }) {
  const reason = checkText(s, r.check, r.reason, 'reason', r.params) ?? `${r.check} ${r.reason}`;
  const fix = r.outcome === 'pass' ? null : checkText(s, r.check, r.reason, 'fix', r.params);
  return (
    <li className="cutoff-reason">
      <div className="cutoff-reason-head">
        <OutcomeLozenge s={s} outcome={r.outcome} />
        <span className="cutoff-reason-check">
          <span className="cutoff-mono">{r.check}</span> {checkTitle(s, r.check)}
        </span>
        {aside}
      </div>
      {context}
      <p>{reason}</p>
      {fix && <p className="cutoff-fix">{fix}</p>}
      <Citations s={s} basis={r.basis} cite={r.cite} />
      {children}
    </li>
  );
}

/** «Source: …» with the verbatim quotes behind it, or the good-practice note when there is no legal source. */
export function Citations({ s, basis, cite }: { s: Strings; basis: string; cite: readonly CheckResult['cite'][number][] }) {
  if (basis === 'good-practice') return <p className="cutoff-hint">{s.page.detail.goodPractice}</p>;
  if (cite.length === 0) return null;
  return (
    <details className="cutoff-cite">
      <summary>
        {s.page.detail.source}: {cite.map((c) => `${shortDoc(c.doc)} ${c.at}`).join('; ')}
      </summary>
      {cite.map((c, i) => (
        <blockquote key={i} lang="en">
          <p>{c.quote}</p>
          <footer>
            {documents[c.doc]?.title ?? c.doc}, {c.at}.{' '}
            {documents[c.doc]?.url && (
              <a href={documents[c.doc]!.url} target="_blank" rel="noreferrer">
                {s.page.detail.open}
              </a>
            )}
            <span className="cutoff-hint"> {s.page.detail.officialQuote}</span>
          </footer>
        </blockquote>
      ))}
    </details>
  );
}

const shortDoc = (doc: string): string => documents[doc]?.short ?? doc;
