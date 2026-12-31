import type { MapFeature } from '@features/map/mapController.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { TransportType } from '@shared/transportTypeDefs.js';
import { routeLegOf } from '../mapSources.js';
import { legTransports } from '../model/legTransports.js';
import { routeUpToDateSelector } from '../model/reducer.js';
import { stretchBounds } from '../model/shaping.js';

type RouteTransports = {
  /** What the whole route goes by; none where its segments differ. */
  route: TransportType | undefined;
  /** The segment the feature is of, where the route has others. */
  segment: { leg: number; transport: TransportType } | undefined;
};

/** The transports that can be changed on this feature of the route. */
export function useRouteTransports(
  feature: MapFeature | undefined,
): RouteTransports {
  const points = useAppSelector((state) => state.routePlanner.points);

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const mode = useAppSelector((state) => state.routePlanner.mode);

  // A line drawn for other points numbers its legs differently.
  const current = useAppSelector(routeUpToDateSelector);

  // Only an ordered route honours the segments' own transports.
  if (mode !== 'route') {
    return { route: transportType, segment: undefined };
  }

  const legs = legTransports(points, transportType);

  const leg = routeLegOf(feature);

  const transport = leg === undefined ? undefined : legs[leg];

  const route = new Set(legs).size > 1 ? undefined : (legs[0] ?? transportType);

  if (!current || leg === undefined || transport === undefined) {
    return { route, segment: undefined };
  }

  const [from, to] = stretchBounds(points, mode, leg);

  return {
    route,
    segment: from > 0 || to < legs.length - 1 ? { leg, transport } : undefined,
  };
}
