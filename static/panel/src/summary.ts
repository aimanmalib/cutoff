// Evidence summary (PRD §4.1.5 «ringkasan bukti, halaman cetak»): one self-contained HTML page the panel prints through a
// hidden frame and offers as a download beside the GeoJSON files. Pure string building, every value escaped; the text
// comes from locales/<lang>.json → panel.export.doc. It is a printed document, so it carries its own plain print styles
// (Jira's design tokens do not exist outside Jira).
import sources from '../../../config/sources.json' with { type: 'json' };
import type { DecisionReason, ExportResult, Finding } from '../../../engine/index.js';
import type { PanelState } from '../../../src/shipment-api.js';
import { fill } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';

export interface SummaryInput {
  s: Strings;
  lang: string;
  key: string;
  at: Date;
  state: PanelState;
  result: ExportResult;
  /** The panel's one-sentence form of a decision reason. */
  reasonText: (r: DecisionReason) => string;
  /** The locale text of a stored finding. */
  findingText: (f: Finding) => string;
  /** Display name of an account id. */
  who: (accountId: string) => string;
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]!);

const documents = sources.documents as Record<string, { title: string }>;
type Cite = { doc: string; at: string };

const table = (head: Record<string, string>, rows: string[][]) =>
  `<table><thead><tr>${Object.values(head)
    .map((h) => `<th scope="col">${esc(h)}</th>`)
    .join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export function evidenceSummary(i: SummaryInput): string {
  const { s, lang, key, state, result } = i;
  const d = s.panel.export.doc;
  const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const when = (iso: string) => new Date(iso).toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' });
  const plotsById = new Map(state.plots.map((p) => [p.id, p]));
  const setsById = new Map(state.linked.map((x) => [x.id, x]));

  const files = table(
    d.fileColumns,
    result.files.map((f) => [`<code>${esc(f.name)}</code>`, esc(f.country), esc(num.format(f.plots)), esc(f.suppliers.join(', '))]),
  );
  const plotRows = result.files.flatMap((f) =>
    f.plotIds.flatMap((id) => {
      const p = plotsById.get(id);
      if (!p) return [];
      const sc = p.screening;
      const forest =
        sc && sc.status === 'done' && sc.forestShare !== null
          ? fill(d.screened, { share: num.format(sc.forestShare * 100), layer: sc.layer, at: when(sc.at) })
          : d.notScreened;
      const ev = p.evidence.length ? p.evidence.map((e) => fill(d.evidence, { note: e.note, who: i.who(e.reviewer), at: when(e.at) })).join('; ') : d.noEvidence;
      return [[esc(p.label), esc(setsById.get(p.setId)?.supplier ?? ''), esc(p.areaHa === null ? '' : num.format(p.areaHa)), esc(forest), esc(ev)]];
    }),
  );
  const cites: Cite[] = [...sources.screening.cite];
  const omitted = result.omitted.map((o) => {
    const set = setsById.get(o.setId);
    const where = o.plotLabel ?? (set ? `${set.supplier}, ${set.commodity}, ${set.country}` : o.setId);
    const reason = o.finding ? i.findingText(o.finding) : '';
    if (o.finding) cites.push(...((sources.checks as Record<string, { cite: Cite[] }>)[o.finding.check]?.cite ?? []));
    return `<li><strong>${esc(where)}</strong>: ${esc(fill(s.panel.export.omit[o.why], { reason }))}</li>`;
  });
  const seen = new Set<string>();
  const sourceItems = cites.flatMap((c) => {
    const line = `${documents[c.doc]?.title ?? c.doc}, ${c.at}`;
    if (seen.has(line)) return [];
    seen.add(line);
    return [`<li>${esc(line)}</li>`];
  });
  const reasons = state.decision.reasons.map((r) => `<li>${esc(i.reasonText(r))}</li>`);

  return `<!doctype html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fill(d.title, { key }))}</title>
<style>
@page { margin: 16mm; }
body { font: 14px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: #172b4d; max-width: 60rem; margin: 24px auto; padding: 0 16px; }
h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 28px 0 8px; }
p { margin: 4px 0; max-width: 70ch; } .muted { color: #44546f; }
table { width: 100%; border-collapse: collapse; font-size: 13px; } th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #dcdfe4; overflow-wrap: anywhere; }
th { font-weight: 600; border-bottom-color: #8590a2; } code { font: 12px ui-monospace, monospace; }
ul { padding-left: 20px; } li { margin: 4px 0; } .outcome { font-weight: 700; }
button { font: inherit; padding: 6px 12px; margin-top: 12px; }
@media print { button { display: none; } body { margin: 0; max-width: none; } tr { break-inside: avoid; } }
</style></head><body>
<h1>${esc(fill(d.title, { key }))}</h1>
<p class="muted">${esc(fill(d.prepared, { at: i.at.toLocaleString(lang), key }))}</p>
<p>${esc(d.notice)}</p>
<h2>${esc(d.decision)}</h2>
<p class="outcome">${esc(s.panel.outcome[state.decision.outcome])}</p>
${reasons.length ? `<h2>${esc(d.reasons)}</h2><ul>${reasons.join('')}</ul>` : ''}
<h2>${esc(d.files)}</h2>
${result.files.length ? files : `<p>${esc(s.panel.export.none)}</p>`}
${plotRows.length ? `<h2>${esc(d.plots)}</h2>${table(d.plotColumns, plotRows)}<p class="muted">${esc(sources.screening.notice)}</p>` : ''}
${omitted.length ? `<h2>${esc(d.omitted)}</h2><ul>${omitted.join('')}</ul>` : ''}
<h2>${esc(d.sources)}</h2><ul>${sourceItems.join('')}</ul>
<p class="muted">${esc(sources.screening.attribution)}</p>
<button type="button" onclick="window.print()">${esc(d.printButton)}</button>
</body></html>
`;
}
