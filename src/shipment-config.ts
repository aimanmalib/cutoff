// The shipment functions' config, read from config/rules.json (one place for the Forge app and the preview server).
import rules from '../config/rules.json' with { type: 'json' };
import type { ShipmentConfig } from './shipment-api.js';

export const ADMIN_MODULE_KEY = 'cutoff-admin';

/** imagePrefix: stored map images must come from this WMS URL (the preview passes its own recorded-tile server). */
export function shipmentConfig(imagePrefix: string = rules.screening.wmsUrl): ShipmentConfig {
  return {
    decision: rules.decision,
    admin: rules.admin,
    screening: { layer: rules.screening.layer, evidenceSharePct: rules.screening.evidenceSharePct },
    commodities: rules.geometry.commodities,
    maxPlots: rules.geometry.limits.placesPerStatement,
    maxRequestBytes: rules.transport.frontEndInvokeMaxBytes,
    adminModuleKey: ADMIN_MODULE_KEY,
    export: { pagePlots: rules.export.pagePlots },
    imagePrefix,
  };
}
