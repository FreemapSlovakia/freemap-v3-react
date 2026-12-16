import type { LayerSpecification } from 'maplibre-gl';

/**
 * Where the features drawn over the maps go, bottom first. A feature's layer
 * names its slot as `beforeId` and sits right under it, so the maps changing
 * never reorders it.
 */
export const SLOTS = {
  halo: 'fm-slot-halo',
  lines: 'fm-slot-lines',
  /** Labels shown always, under every marker so none hides one. */
  permanentLabels: 'fm-slot-permanent-labels',
  /** Markers under the others' (events). */
  lowPoints: 'fm-slot-low-points',
  points: 'fm-slot-points',
  /** Over every marker, under the hovered one's label. */
  photoThumbnails: 'fm-slot-photo-thumbnails',
  labels: 'fm-slot-labels',
} as const;

/** Drawing nothing, they only hold the places; last in every style. */
export const slotLayers: LayerSpecification[] = Object.values(SLOTS).map(
  (id) => ({ id, type: 'background', layout: { visibility: 'none' } }),
);
