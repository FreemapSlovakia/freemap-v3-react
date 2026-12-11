import type { LayerSpecification } from 'maplibre-gl';

/**
 * Where the features drawn over the maps go, bottom first, as Leaflet's panes
 * order them. A feature's layer names its slot as `beforeId` and sits right
 * under it, so the maps changing never reorders it.
 */
export const SLOTS = {
  halo: 'fm-slot-halo',
  lines: 'fm-slot-lines',
  points: 'fm-slot-points',
  labels: 'fm-slot-labels',
} as const;

/** Drawing nothing, they only hold the places; last in every style. */
export const slotLayers: LayerSpecification[] = Object.values(SLOTS).map(
  (id) => ({ id, type: 'background', layout: { visibility: 'none' } }),
);
