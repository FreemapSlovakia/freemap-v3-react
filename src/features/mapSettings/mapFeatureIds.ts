// Free of imports, as the map style takes these too.

/** The tools' features on the map, the Map layers panel's rows; top first. */
export const MAP_FEATURE_IDS = [
  'gps-recorder',
  'search',
  'objects',
  'tracking',
  'data',
  'route',
  'changesets',
] as const;

export type MapFeatureId = (typeof MAP_FEATURE_IDS)[number];

export const isMapFeature = (item: string): item is MapFeatureId =>
  (MAP_FEATURE_IDS as readonly string[]).includes(item);

/**
 * All the app itself draws over the maps, in its default order, top first: the
 * tools' features and, by their types, the feature layers (OSM notes,
 * Wikipedia, events, photos). Each has a band of slots in the map style.
 */
export const STACKED_FEATURE_IDS = [
  'n',
  'w',
  ...MAP_FEATURE_IDS,
  'A',
  'I',
] as const;

export type StackedFeatureId = (typeof STACKED_FEATURE_IDS)[number];

export const isStackedFeature = (item: string): item is StackedFeatureId =>
  (STACKED_FEATURE_IDS as readonly string[]).includes(item);
