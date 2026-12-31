import type { MapFeature } from '@features/map/mapController.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import { routePointOf } from '../mapSources.js';
import type { RoutePoint } from '../model/actions.js';
import { isStartOnly } from '../model/reducer.js';

type RouteContinuation = {
  /** The route's point the menu was opened on. */
  index: number | undefined;
  point: RoutePoint | undefined;
  /** Where the route would go on to: that point, or the menu's place. */
  target: LatLon;
  /** Whether it can: not from no start, nor from the finish to itself. */
  extendable: boolean;
};

/** How the map's context menu continues the route. */
export function useRouteContinuation(
  at: LatLon,
  feature: MapFeature | undefined,
): RouteContinuation {
  const points = useAppSelector((state) => state.routePlanner.points);

  const finishOnly = useAppSelector((state) => state.routePlanner.finishOnly);

  const onlyStart = useAppSelector((state) => isStartOnly(state.routePlanner));

  const index = routePointOf(feature);

  const point = index === undefined ? undefined : points[index];

  return {
    index,
    point,
    target: point ?? at,
    extendable:
      points.length > 0 &&
      !finishOnly &&
      !onlyStart &&
      index !== points.length - 1,
  };
}
