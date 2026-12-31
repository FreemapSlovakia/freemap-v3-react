import type { MapFeature } from '@features/map/mapController.js';
import { useHoldMenuPlace } from '@features/map/menuPlace.js';
import type { LatLon } from '@shared/types/common.js';
import { useRouteContinuation } from '../hooks/useRouteContinuation.js';

type Props = {
  /** As `RoutePlanMenuItems` has them. */
  at: LatLon;
  feature: MapFeature | undefined;
};

/** Holds the preview of the next leg at the open menu's place. */
export function RouteMenuPlace({ at, feature }: Props): null {
  const { target, extendable } = useRouteContinuation(at, feature);

  useHoldMenuPlace(extendable ? target : null);

  return null;
}
