import {
  MAP_FEATURE_IDS,
  type MapFeatureId,
} from '@features/mapSettings/mapFeatureIds.js';
import type { LayerSpecification } from 'maplibre-gl';

/** A band's parts, bottom first; `over` is for hit lines and a track's head. */
const BAND_PARTS = ['areas', 'casing', 'lines', 'colorized', 'over'] as const;

/** The slot of a feature's band; used as those of `SLOTS`. */
export const bandSlot = (
  band: MapFeatureId,
  part: (typeof BAND_PARTS)[number],
) => `fm-slot-${band}-${part}`;

/** Where a feature's markers go, over every band; used as those of `SLOTS`. */
export const bandPointsSlot = (band: MapFeatureId) => `fm-slot-${band}-points`;

/**
 * Where the features drawn over the maps go. A feature's layer names its slot
 * as `beforeId` and sits right under it, so the maps changing never reorders
 * it. Layers of one slot stack in the order they were added; `useLayerOrder`
 * keeps those of several sources in theirs.
 */
export const SLOTS = {
  /** The photos layer, under every band. */
  photos: 'fm-slot-photos',
  /** Lines and areas with no band of their own, over the bands. */
  lines: 'fm-slot-lines',
  /** Labels shown always, under every marker so none hides one. */
  permanentLabels: 'fm-slot-permanent-labels',
  /** Markers under the others' (events). */
  lowPoints: 'fm-slot-low-points',
  /** Markers of no band, and the handles of what is edited. */
  points: 'fm-slot-points',
  /** Over every marker, under the hovered one's label. */
  photoThumbnails: 'fm-slot-photo-thumbnails',
  labels: 'fm-slot-labels',
} as const;

/**
 * Bottom first, the features as `order` has them, top first; drawing nothing,
 * they only hold the places. Last in every style.
 */
export function slotLayers(
  order: readonly MapFeatureId[] = MAP_FEATURE_IDS,
): LayerSpecification[] {
  const bands = order.toReversed();

  return [
    SLOTS.photos,
    ...bands.flatMap((band) => BAND_PARTS.map((part) => bandSlot(band, part))),
    SLOTS.lines,
    SLOTS.permanentLabels,
    SLOTS.lowPoints,
    ...bands.map(bandPointsSlot),
    SLOTS.points,
    SLOTS.photoThumbnails,
    SLOTS.labels,
  ].map((id) => ({ id, type: 'background', layout: { visibility: 'none' } }));
}

export const slotIds: ReadonlySet<string> = new Set(
  slotLayers().map(({ id }) => id),
);
