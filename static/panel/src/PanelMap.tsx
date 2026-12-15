// The selected plot drawn over the stored 2020 forest image (same PlotMap as the page). Geometry is loaded per plot so
// the panel state stays small for large sets.
import { useEffect, useState } from 'react';
import type { Plot } from '../../../engine/index.js';
import type { PanelPlot } from '../../../src/shipment-api.js';
import type { PlotGeometry } from '../../../src/storage/shipment-store.js';
import { call, messageOf } from '../../shared/src/call.js';
import { fill, formatShare } from '../../page/src/model.js';
import type { Strings } from '../../page/src/i18n.js';
import { PlotMap } from '../../page/src/PlotMap.js';
import type { ScreenState } from '../../page/src/Results.js';

export function PanelMap({ s, lang, plot }: { s: Strings; lang: string; plot: PanelPlot | null }) {
  const [geometry, setGeometry] = useState<PlotGeometry | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!plot) return;
    call<PlotGeometry | null>('shipment.geometry', { plotId: plot.id }).then(setGeometry, (err: unknown) => setError(messageOf(err)));
  }, [plot]);
  if (!plot) return null;
  const sc = plot.screening;
  const share = sc?.status === 'done' && sc.forestShare !== null ? sc.forestShare : null;
  const asPlot: Plot | null = geometry && {
    index: plot.index,
    geometryType: geometry.kind === 'point' ? 'Point' : 'Polygon',
    kind: geometry.kind,
    points: geometry.points,
    polygons: geometry.polygons,
    properties: geometry.kind === 'point' && sc?.assumedHa === null && plot.areaHa !== null ? { Area: plot.areaHa } : {},
    minDecimals: Infinity,
    malformed: false,
  };
  const screen: ScreenState | undefined = sc ? { state: sc.status, result: { ...sc, outcome: 'pass', cached: true }, imageUrl: sc.imageUrl } : undefined;
  return (
    <section className="cutoff-panel-map" aria-labelledby="cutoff-map-h">
      <h3 id="cutoff-map-h" className="cutoff-subhead">
        {s.panel.map.heading}
      </h3>
      <div className="cutoff-panel-map-body">
        {asPlot ? (
          <PlotMap plot={asPlot} screen={screen} label={fill(s.panel.map.label, { plot: plot.label })} />
        ) : (
          <p className={error ? 'cutoff-error' : 'cutoff-hint'}>{error ? fill(s.panel.errorAction, { error }) : s.panel.map.loading}</p>
        )}
        <div className="cutoff-focus-text">
          <p className="cutoff-mono">{plot.label}</p>
          <p className="cutoff-headline" data-testid="panel-forest">
            {!sc ? s.page.headlineNotScreened : share === null ? s.page.headlineUnavailable : share === 0 ? s.page.headlineNone : fill(s.page.headline, { share: formatShare(share) })}
          </p>
          {sc?.status === 'done' && <p className="cutoff-source">{fill(s.page.source, { m: new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(sc.metresPerPixel) })}</p>}
          {sc && <p className="cutoff-notice">{sc.notice}</p>}
          <p className="cutoff-attribution">{s.page.attribution}</p>
        </div>
      </div>
    </section>
  );
}
