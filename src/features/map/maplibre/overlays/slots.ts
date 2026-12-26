import {
  STACKED_FEATURE_IDS,
  type StackedFeatureId,
} from '@features/mapSettings/mapFeatureIds.js';
import type { LayerSpecification } from 'maplibre-gl';

/** A band's parts, bottom first; `over` is for hit lines and a track's head. */
const BAND_PARTS = ['areas', 'casing', 'lines', 'colorized', 'over'] as const;

/** Photos and Wikipedia: their markers stack with the lines, under every pin. */
const DOTS: ReadonlySet<StackedFeatureId> = new Set(['I', 'w']);

/** The slot of a feature's band; used as those of `SLOTS`. */
export const bandSlot = (
  band: StackedFeatureId,
  part: (typeof BAND_PARTS)[number],
) => `fm-slot-${band}-${part}`;

/**
 * Where a feature's markers go, over every map and band but for `DOTS`; used as
 * those of `SLOTS`.
 */
export const bandPointsSlot = (band: StackedFeatureId) =>
  DOTS.has(band) ? bandSlot(band, 'lines') : `fm-slot-${band}-points`;

/**
 * Where the features drawn over the maps go. A feature's layer names its slot
 * as `beforeId` and sits right under it, so the maps changing never reorders
 * it. Layers of one slot stack in the order they were added; `useLayerOrder`
 * keeps those of several sources in theirs.
 */
export const SLOTS = {
  /** Lines and areas with no band of their own, over the bands. */
  lines: 'fm-slot-lines',
  /** Labels shown always, under every pin so none hides one. */
  permanentLabels: 'fm-slot-permanent-labels',
  /** Markers of no band, and the handles of what is edited. */
  points: 'fm-slot-points',
  /** Over every marker, under the hovered one's label. */
  photoThumbnails: 'fm-slot-photo-thumbnails',
  labels: 'fm-slot-labels',
} as const;

// Drawing nothing, they only hold the places.
const toLayers = (ids: readonly string[]): LayerSpecification[] =>
  ids.map((id) => ({
    id,
    type: 'background',
    layout: { visibility: 'none' },
  }));

/** The slots of the features' lines and areas; given and returned bottom first. */
export const bandSlots = (
  bands: readonly StackedFeatureId[],
): LayerSpecification[] =>
  toLayers(
    bands.flatMap((band) => BAND_PARTS.map((part) => bandSlot(band, part))),
  );

/**
 * Those over every map and band, the features' markers among them; they end
 * every style. Given all the features, bottom first.
 */
export const topSlots = (
  bands: readonly StackedFeatureId[],
): LayerSpecification[] =>
  toLayers([
    SLOTS.lines,
    SLOTS.permanentLabels,
    ...bands.filter((band) => !DOTS.has(band)).map(bandPointsSlot),
    SLOTS.points,
    SLOTS.photoThumbnails,
    SLOTS.labels,
  ]);

export const slotIds: ReadonlySet<string> = new Set(
  [...bandSlots(STACKED_FEATURE_IDS), ...topSlots(STACKED_FEATURE_IDS)].map(
    ({ id }) => id,
  ),
);
