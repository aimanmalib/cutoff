// Builds a WMS 1.3.0 GetMap request for the JRC forest map. With EPSG:4326 in WMS 1.3.0 the axis order is lat, lon,
// so BBOX = minLat,minLon,maxLat,maxLon (PRD §5.4). Every service value comes from config/rules.json.

export interface ScreeningConfig {
  wmsUrl: string;
  wmsVersion: string;
  layer: string;
  crs: string;
  format: string;
  forestRgba: [number, number, number, number];
  maxImagePx: number;
  timeoutMs: number;
  attempts: number;
}

export interface LatLonBox {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

export function getMapUrl(cfg: ScreeningConfig, box: LatLonBox, width: number, height: number): string {
  if (!(box.minLat < box.maxLat && box.minLon < box.maxLon)) throw new RangeError('empty bounding box');
  if (box.minLat < -90 || box.maxLat > 90 || box.minLon < -180 || box.maxLon > 180) throw new RangeError('box outside WGS-84');
  for (const side of [width, height]) {
    if (!Number.isInteger(side) || side < 1 || side > cfg.maxImagePx) throw new RangeError(`image side must be 1..${cfg.maxImagePx}`);
  }
  const params = new URLSearchParams({
    SERVICE: 'WMS',
    VERSION: cfg.wmsVersion,
    REQUEST: 'GetMap',
    LAYERS: cfg.layer,
    STYLES: '',
    CRS: cfg.crs,
    BBOX: [box.minLat, box.minLon, box.maxLat, box.maxLon].join(','),
    WIDTH: String(width),
    HEIGHT: String(height),
    FORMAT: cfg.format,
    TRANSPARENT: 'TRUE',
  });
  return `${cfg.wmsUrl}?${params.toString()}`;
}
