import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import { useDispatch } from 'react-redux';
import {
  type PickMode,
  routePlannerSetFinish,
  routePlannerSetPickMode,
  routePlannerSetStart,
} from '../model/actions.js';
import { directLegsSelector } from '../model/reducer.js';

/**
 * Puts a new start or finish on the route, in route mode joined to it by a new
 * leg — a straight one if `straight`, where those are offered.
 */
export function useSetRoutePoint(): (
  end: PickMode,
  at: LatLon,
  straight?: boolean,
) => void {
  const dispatch = useDispatch();

  const directLegs = useAppSelector(directLegsSelector);

  const hasPoints = useAppSelector(
    (state) => state.routePlanner.points.length > 0,
  );

  return (end, { lat, lon }, straight = false) => {
    const direct = straight && directLegs && hasPoints;

    if (direct) {
      trackMatomo(['trackEvent', 'RoutePlanner', 'directLeg']);
    }

    dispatch(
      end === 'start'
        ? routePlannerSetStart({
            lat,
            lon,
            ...(direct ? { transport: 'manual' } : {}),
          })
        : routePlannerSetFinish({
            lat,
            lon,
            legTransport: direct ? 'manual' : undefined,
          }),
    );
  };
}

/** The same for a new finish, which otherwise turns on the picking of the next. */
export function useContinueRoute(): (at: LatLon, straight?: boolean) => void {
  const dispatch = useDispatch();

  const setRoutePoint = useSetRoutePoint();

  const picking = useAppSelector(
    (state) => state.routePlanner.pickMode !== null,
  );

  return (at, straight) => {
    setRoutePoint('finish', at, straight);

    if (!picking) {
      dispatch(routePlannerSetPickMode(null));
    }
  };
}
