// Shapes of data/sample.json (no Node imports: the Cutoff page reads these types too).
import type { Finding, PolygonRings, Position, ShipmentOutcome } from '../../engine/index.js';
import type { StoredScreening } from '../storage/shipment-store.js';

export interface SamplePlot {
  index: number;
  label: string;
  kind: 'point' | 'polygon' | 'other';
  points: Position[];
  polygons: PolygonRings[];
  areaHa: number | null;
  findings: Finding[];
  screening: StoredScreening | null;
}

export interface SampleSet {
  key: string;
  supplier: string;
  commodity: string;
  country: string;
  periodStart: string;
  periodEnd: string;
  fileSha256: string;
  findings: Finding[];
  plots: SamplePlot[];
}

export interface SampleShipment {
  ref: string;
  summary: string;
  sets: string[];
  quantityKg: number;
  /** What the panel shows right after «Load sample» (no evidence recorded yet). */
  decision: ShipmentOutcome;
  /** Check ids and reason codes behind the decision, in the panel's order, without repeats. */
  because: string[];
}

export interface SampleData {
  exporter: string;
  sets: SampleSet[];
  shipments: SampleShipment[];
}

