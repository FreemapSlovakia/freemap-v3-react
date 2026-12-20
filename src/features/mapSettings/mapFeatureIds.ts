/**
 * The tools' features on the map, top first: the Map layers panel's rows and,
 * reversed, the bands their lines and areas are drawn in. Free of imports, as
 * the map style takes it too.
 */
export const MAP_FEATURE_IDS = [
  'search',
  'objects',
  'gps-recorder',
  'tracking',
  'data',
  'route',
  'changesets',
] as const;

export type MapFeatureId = (typeof MAP_FEATURE_IDS)[number];
