import type { MapFeature } from '@features/map/mapController.js';

export const ROUTE_LINES_SOURCE = 'fm-route';

/** Where a drag of the line would add a point. */
export const ROUTE_GHOST_SOURCE = 'fm-route-ghost';

/** The route's points, by their index. */
export const ROUTE_POINTS_SOURCE = 'fm-route-points';

export const ROUTE_POINTS_LAYER = `${ROUTE_POINTS_SOURCE}/markers`;

/** What a new route point doesn't snap to. */
export const isOwnRoute = ({ source }: MapFeature): boolean =>
  source === ROUTE_LINES_SOURCE || source === ROUTE_POINTS_SOURCE;

/** The route point this map feature is, by its index. */
export const routePointOf = (
  feature: MapFeature | undefined,
): number | undefined =>
  feature?.source === ROUTE_POINTS_SOURCE ? Number(feature.id) : undefined;

/** The alternative and leg a line's `<alternative>/<leg>` id names. */
export function parseRouteLineId(id: string): { alt: number; leg: number } {
  const [alt = 0, leg = 0] = id.split('/').map(Number);

  return { alt, leg };
}

/** The leg this map feature draws, of any alternative. */
export const routeLegOf = (
  feature: MapFeature | undefined,
): number | undefined =>
  feature?.source === ROUTE_LINES_SOURCE
    ? parseRouteLineId(feature.id).leg
    : undefined;
