// The plot drawn in SVG over the JRC 2020 forest layer, in the map's own pixel frame (the same GetMap box the backend
// counted). Before the map answers, the plot is drawn alone on the sunken surface.
import type { Plot } from '../../../engine/index.js';
import { METRES_PER_DEGREE, pathOf, plotBox, pointRadiusM, projector, type Box } from './model.js';
import type { ScreenState } from './Results.js';

const VIEW = 320;

export function PlotMap({ plot, screen, label }: { plot: Plot; screen: ScreenState | undefined; label: string }) {
  const r = screen?.result;
  const radiusM = pointRadiusM(plot);
  const box: Box | null = r
    ? { minLon: r.bbox.minLon, minLat: r.bbox.minLat, maxLon: r.bbox.maxLon, maxLat: r.bbox.maxLat }
    : pad(plotBox(plot, radiusM));
  if (!box) return null;
  // Keep the ground's aspect in metres: the longer side fills VIEW.
  const midLat = ((box.minLat + box.maxLat) / 2) * (Math.PI / 180);
  const metresWide = (box.maxLon - box.minLon) * METRES_PER_DEGREE * Math.cos(midLat);
  const metresHigh = (box.maxLat - box.minLat) * METRES_PER_DEGREE;
  const pxPerM = VIEW / Math.max(metresWide, metresHigh);
  const width = metresWide * pxPerM;
  const height = metresHigh * pxPerM;
  const project = projector(box, width, height);
  return (
    <svg className="cutoff-map" viewBox={`0 0 ${width.toFixed(2)} ${height.toFixed(2)}`} role="img" aria-label={label}>
      <rect className="cutoff-map-ground" width={width} height={height} />
      {screen?.imageUrl && r?.status === 'done' && (
        <image href={screen.imageUrl} width={width} height={height} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
      )}
      {plot.polygons.length > 0 && <path className="cutoff-map-plot" d={pathOf(plot, project)} fillRule="evenodd" />}
      {plot.points.map((p, i) => {
        const [x, y] = project(p[0], p[1]);
        return (
          <g key={i}>
            <circle className="cutoff-map-plot cutoff-map-buffer" cx={x} cy={y} r={Math.max(2, radiusM * pxPerM)} />
            <circle className="cutoff-map-point" cx={x} cy={y} r={3} />
          </g>
        );
      })}
    </svg>
  );
}

function pad(b: Box | null): Box | null {
  if (!b) return null;
  const dx = Math.max((b.maxLon - b.minLon) * 0.15, 0.0005);
  const dy = Math.max((b.maxLat - b.minLat) * 0.15, 0.0005);
  return { minLon: b.minLon - dx, minLat: b.minLat - dy, maxLon: b.maxLon + dx, maxLat: b.maxLat + dy };
}
