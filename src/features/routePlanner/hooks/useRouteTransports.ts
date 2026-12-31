import type { MapFeature } from '@features/map/mapController.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { TransportType } from '@shared/transportTypeDefs.js';
import { routeLegOf } from '../mapSources.js';
import { routeKey } from '../model/actions.js';
import { legTransports } from '../model/legTransports.js';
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
  const current = useAppSelector(
    ({ routePlanner }) => routePlanner.resultKey === routeKey(routePlanner),
  );

  // Only an ordered route honours the segments' own transports.
  if (mode !== 'route') {
    return { route: transportType, segment: undefined };
  }

  const legs = legTransports(points, transportType);

  const leg = routeLegOf(feature);

  const transport = leg === undefined ? undefined : legs[leg];

  const segmentOf = (leg: number, transport: TransportType) => {
    const [from, to] = stretchBounds(points, mode, leg);

    return from > 0 || to < legs.length - 1 ? { leg, transport } : undefined;
  };

  return {
    route: new Set(legs).size > 1 ? undefined : (legs[0] ?? transportType),
    segment:
      !current || leg === undefined || transport === undefined
        ? undefined
        : segmentOf(leg, transport),
  };
}
