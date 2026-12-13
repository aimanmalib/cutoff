// Shipment decision lozenge (docs/REKA.md: Blocked = removed, Needs review = moved, Evidence complete = success), shared by
// the shipment panel and the sample strip on the Cutoff page.
import Lozenge from '@atlaskit/lozenge';
import type { ShipmentOutcome } from '../../../engine/index.js';
import type { Strings } from '../../page/src/i18n.js';

const APPEARANCE: Record<ShipmentOutcome, 'success' | 'moved' | 'removed'> = { complete: 'success', review: 'moved', blocked: 'removed' };

export function ShipmentLozenge({ s, outcome }: { s: Strings; outcome: ShipmentOutcome }) {
  return (
    <Lozenge appearance={APPEARANCE[outcome]} isBold>
      {s.panel.outcome[outcome]}
    </Lozenge>
  );
}
