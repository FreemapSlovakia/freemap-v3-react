import type {
  Alternative,
  Leg,
  RoutePoint,
  RoutingMode,
  Waypoint,
} from './actions.js';
import { type Climb, climbBetween, type RouteHeight } from './routeProfile.js';
import { joinStretch } from './shaping.js';

/** Metres and seconds so far, and since the previous waypoint (`…Diff`). */
export type RouteFigures = {
  distance: number;
  duration: number;
  distanceDiff?: number;
  durationDiff?: number;
  /** At the place itself. */
  ele?: number;
  climb?: Climb;
  climbDiff?: Climb;
};

type Route = {
  alternative: Alternative | undefined;
  points: readonly RoutePoint[];
  mode: RoutingMode;
  waypoints: readonly Waypoint[];
  /** None until known. */
  heights: readonly RouteHeight[];
};

/** The stretch ending with leg `i`; none from the start, being all so far. */
function lastStretch(
  points: readonly RoutePoint[],
  mode: RoutingMode,
  legs: readonly Leg[],
  i: number,
) {
  const stretch = i > 0 ? joinStretch(points, mode, legs, i) : undefined;

  return stretch && stretch.bounds[0] > 0 ? stretch : undefined;
}

/**
 * The route up to the end of leg `i` (a waypoint's tooltip), and the stretch
 * from the previous real waypoint, over any shaping points between.
 */
export function pointFigures(
  i: number,
  { alternative, points, mode, waypoints, heights }: Route,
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

  const stretch = lastStretch(points, mode, alternative?.legs ?? [], ii);

  return {
    distance,
    duration,
    distanceDiff: stretch?.metres,
    durationDiff: stretch?.seconds,
    ele: heights[ii + 1]?.ele,
    climb: climbBetween(heights, 0, ii + 1),
    climbDiff: stretch && climbBetween(heights, stretch.bounds[0], ii + 1),
  };
}

/** The whole route, with its last stretch's share as a waypoint gives its own. */
export function summaryFigures({
  alternative,
  points,
  mode,
  heights,
}: Omit<Route, 'waypoints'>): RouteFigures | null {
  if (!alternative?.distance) {
    return null;
  }

  const last = lastStretch(
    points,
    mode,
    alternative.legs,
    alternative.legs.length - 1,
  );

  return {
    distance: alternative.distance,
    duration: alternative.duration,
    distanceDiff: last?.metres,
    durationDiff: last?.seconds,
    ele: heights.at(-1)?.ele,
    climb: climbBetween(heights, 0, heights.length - 1),
    climbDiff:
      last && climbBetween(heights, last.bounds[0], heights.length - 1),
  };
}
