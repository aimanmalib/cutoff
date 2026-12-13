// Cutoff geometry engine: pure TypeScript, no Forge or browser dependency, shared by the Jira app and the demo site.
// Checks G1–G13 (docs/CHECKS.md, generated from config) each live in engine/checks/; thresholds and outcomes come from
// config/rules.json → geometry, citations from config/sources.json, country outlines from data/borders-ne50m.json.
export * from './types.js';
export { citer, createEngine, type Engine, type EngineConfig, type SourcesConfig } from './run.js';
export { geometryRules, outcomeOf, type GeometryRules } from './rules.js';
export { parseGeoJson, decimalsOf, type Parsed } from './parse.js';
export { splitByCountry } from './split.js';
export { Borders, type BorderData } from './borders.js';
export { ringIsClosed, truncate, selfCrossing, canonicalRing } from './geo/ring.js';
export { ringAreaM2, polygonAreaM2, distanceM } from './geo/sphere.js';
export { inPolygon, overlapShare } from './geo/plane.js';
export { CHECKS } from './checks/index.js';
export {
  decide,
  decisionRules,
  followUps,
  needsEvidence,
  SHIPMENT_OUTCOMES,
  type Actor,
  type Decision,
  type DecisionEvidence,
  type DecisionPlot,
  type DecisionReason,
  type DecisionRules,
  type DecisionScreening,
  type DecisionSet,
  type FollowUp,
  type ReasonCode,
  type ShipmentOutcome,
} from './decision.js';
export {
  buildExport,
  coordinateText,
  exportRules,
  type ExportFile,
  type ExportOmission,
  type ExportPlot,
  type ExportResult,
  type ExportRules,
  type ExportSet,
  type OmitWhy,
} from './export.js';
