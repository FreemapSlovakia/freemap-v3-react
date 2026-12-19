import type {
  Alternative,
  RoutePoint,
  RoutingMode,
  Waypoint,
} from './actions.js';
import { joinStretch } from './shaping.js';

/** Metres and seconds so far, and since the previous waypoint (`…Diff`). */
export type RouteFigures = {
  distance: number;
  duration: number;
  distanceDiff?: number;
  durationDiff?: number;
};

type Route = {
  alternative: Alternative | undefined;
  points: readonly RoutePoint[];
  mode: RoutingMode;
  waypoints: readonly Waypoint[];
};

/**
 * The route up to the end of leg `i` (a waypoint's tooltip), and the stretch
 * from the previous real waypoint, over any shaping points between.
 */
export function pointFigures(
  i: number,
  { alternative, points, mode, waypoints }: Route,
): RouteFigures {
  const ii =
    mode === 'route' ? i : (waypoints[i + 1]?.waypoint_index ?? -10) - 1;

  let distance = 0;

  let duration = 0;

  for (let j = 0; j <= ii; j++) {
    const leg = alternative?.legs[j];

    if (leg) {
      distance += leg.distance;

      duration += leg.duration;
    }
  }

  const stretch =
    ii > 0 ? joinStretch(points, mode, alternative?.legs ?? [], ii) : undefined;

  return {
    distance,
    duration,
    distanceDiff: stretch?.metres,
    durationDiff: stretch?.seconds,
  };
}

/** The whole route, with its last stretch's share as a waypoint gives its own. */
export function summaryFigures({
  alternative,
  points,
  mode,
}: Omit<Route, 'waypoints'>): RouteFigures | null {
  if (!alternative?.distance) {
    return null;
  }

  const last =
    alternative.legs.length > 1
      ? joinStretch(points, mode, alternative.legs, alternative.legs.length - 1)
      : undefined;

  return {
    distance: alternative.distance,
    duration: alternative.duration,
    distanceDiff: last?.metres,
    durationDiff: last?.seconds,
  };
}
