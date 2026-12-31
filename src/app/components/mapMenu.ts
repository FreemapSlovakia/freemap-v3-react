import { loadedFeatureOf } from '@features/dataViewer/model/dataViewerFeatures.js';
import { handleOf } from '@features/dataViewer/vertexHandle.js';
import type { MapFeature } from '@features/map/mapController.js';
import { OBJECTS_SOURCE } from '@features/objects/model/objectFeatures.js';
import { routeLegOf, routePointOf } from '@features/routePlanner/mapSources.js';
import { SEARCH_SOURCE } from '@features/search/model/searchFeatures.js';
import { trackedDeviceOf } from '@features/tracking/mapSources.js';

/**
 * What the app is busy with, which decides what its map menu is about; the route
 * planner is `planner-idle` while open with no point being picked.
 */
export type MenuMode =
  'drawing' | 'planning' | 'planner-idle' | 'embedded' | 'free';

/** What the menu was opened on; features with no items of their own are `map`. */
export type MenuTarget =
  | 'vertex'
  | 'loaded'
  | 'route-point'
  | 'route'
  | 'result'
  | 'object'
  | 'device'
  | 'map';

/**
 * The menu's groups of items. The place ones come last: whole, without the
 * views and the forecast on a line or polygon (`shape`), or `brief`.
 */
export type MenuSection =
  | 'draw'
  | 'plan'
  | 'selected-shape'
  | 'loaded'
  | 'route'
  | 'result'
  | 'object'
  | 'device'
  | 'place'
  | 'place-shape'
  | 'place-brief'
  | 'open-in';

export function menuTargetOf(feature: MapFeature | undefined): MenuTarget {
  const handle = handleOf(feature);

  return handle
    ? handle.kind === 'v'
      ? 'vertex'
      : 'loaded'
    : loadedFeatureOf(feature) !== undefined
      ? 'loaded'
      : routePointOf(feature) !== undefined
        ? 'route-point'
        : routeLegOf(feature) !== undefined
          ? 'route'
          : feature?.source === SEARCH_SOURCE
            ? 'result'
            : feature?.source === OBJECTS_SOURCE
              ? 'object'
              : trackedDeviceOf(feature) !== undefined
                ? 'device'
                : 'map';
}

const OWN_SECTION: Record<MenuTarget, MenuSection[]> = {
  vertex: ['loaded'],
  loaded: ['loaded'],
  'route-point': ['route'],
  route: ['route'],
  result: ['result'],
  object: ['object'],
  device: ['device'],
  map: [],
};

/** Whether the menu is on a line or polygon, not on a marker or a vertex. */
export function onShape(
  feature: MapFeature | undefined,
  target: MenuTarget,
): boolean {
  return (
    target !== 'map' &&
    target !== 'vertex' &&
    (handleOf(feature) !== undefined || !feature?.at || Boolean(feature.onLine))
  );
}

/**
 * The mode's own items come first, or outside one those of what is under the
 * pointer; on a point of what is being made there is nothing else.
 */
export function menuSections(
  mode: MenuMode,
  target: MenuTarget,
  shape = false,
): MenuSection[] {
  switch (mode) {
    case 'embedded':
      return ['place'];

    case 'drawing':
      return target === 'vertex'
        ? ['draw']
        : ['draw', 'place-brief', 'open-in'];

    case 'planning':
      return target === 'route-point'
        ? ['plan']
        : ['plan', 'place-brief', 'open-in'];

    case 'planner-idle':
      return target === 'route-point'
        ? ['plan']
        : [
            'selected-shape',
            ...OWN_SECTION[target],
            'plan',
            'place-brief',
            'open-in',
          ];

    case 'free':
      return [
        'selected-shape',
        ...OWN_SECTION[target],
        shape ? 'place-shape' : 'place',
        'open-in',
      ];
  }
}
