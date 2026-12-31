import type { LatLon } from '@shared/types/common.js';
import type { Feature, LineString } from 'geojson';
import type {
  Alternative,
  PickMode,
  RoutePoint,
  RoutingMode,
  StepMode,
  Waypoint,
} from './actions.js';
import {
  INACTIVE_ALTERNATIVE_COLOR,
  STEP_MODE_COLORS,
  stepModeDashArray,
  stopNumber,
  type WaypointKind,
  waypointKind,
} from './routeColors.js';
import { isShaping } from './shaping.js';

export type RouteLineProps = {
  /** `<alternative>/<leg>`: what a click selects. */
  id: string;
  shape: 'none';
  active: boolean;
  /** Of the selected stretch, wearing the selection casing. */
  selected: boolean;
  /** Joins two legs; neither clicked nor selected. */
  connector: boolean;
  /** Where routing gave up; kept over a colorized line. */
  error: boolean;
  color: string;
  /** Dotted, as the mode is drawn (`stepModeDashArray`). */
  dotted: boolean;
  /** The active alternative over the others. */
  order: number;
};

/**
 * Every alternative's steps as lines, the active one's in their mode's color
 * and dash, the others grey; `selectedStretch` is the first and last leg of a
 * selected stretch of the active one.
 */
export function routeLines(
  alternatives: readonly Alternative[],
  activeIndex: number,
  selectedStretch: readonly [number, number] | undefined,
): Feature<LineString, RouteLineProps>[] {
  // The active one last, so a click on a road shared with another takes it.
  const order = alternatives
    .map((alternative, alt) => ({ alternative, alt }))
    .toSorted(
      (a, b) => Number(a.alt === activeIndex) - Number(b.alt === activeIndex),
    );

  return order.flatMap(({ alternative, alt }) => {
    const active = alt === activeIndex;

    return alternative.legs.flatMap((leg, legIndex) =>
      leg.steps.flatMap((step) => {
        if (step.geometry.coordinates.length < 2) {
          return [];
        }

        const mode: StepMode = step.mode;

        const connector = Boolean(step.connector);

        return [
          {
            type: 'Feature' as const,
            geometry: {
              type: 'LineString' as const,
              coordinates: step.geometry.coordinates.map(([lon, lat]) => [
                lon,
                lat,
              ]),
            },
            properties: {
              id: `${alt}/${legIndex}`,
              shape: 'none' as const,
              active,
              selected:
                active &&
                !connector &&
                selectedStretch !== undefined &&
                legIndex >= selectedStretch[0] &&
                legIndex <= selectedStretch[1],
              connector,
              error: mode === 'error',
              color: active
                ? STEP_MODE_COLORS[mode]
                : INACTIVE_ALTERNATIVE_COLOR,
              dotted: stepModeDashArray(mode) !== undefined,
              order: active ? 1 : 0,
            },
          },
        ];
      }),
    );
  });
}

export type RoutePointMarker = {
  kind: WaypointKind;
  /** None for a start, a finish, a shaping point and before the result. */
  number: number | undefined;
  shaping: boolean;
  /** The ends over the points between, the shaping ones lowest. */
  order: number;
};

/** What the map marks each of the route's points with. */
export function routePointMarkers(
  points: readonly RoutePoint[],
  {
    finishOnly,
    mode,
    waypoints,
  }: { finishOnly: boolean; mode: RoutingMode; waypoints: Waypoint[] },
): RoutePointMarker[] {
  return points.map((_, i) => {
    const kind = waypointKind(i, points.length, finishOnly, mode);

    const shaping = isShaping(points, i, mode);

    return {
      kind,
      number:
        kind !== 'stop' || i === 0 || shaping
          ? undefined
          : stopNumber(i, mode, waypoints, points),
      shaping,
      order: kind !== 'stop' ? 10 : shaping ? 0 : 1,
    };
  });
}

/**
 * Where a straight leg put before the start or after the finish joins the route:
 * the end of the line routed there, which may lie off the point.
 */
export function straightLegStart(
  points: readonly LatLon[],
  /** The route through these very points, if there is one. */
  alternative: Alternative | undefined,
  end: PickMode,
): LatLon | undefined {
  const at = end === 'start' ? 0 : -1;

  const [lon, lat] =
    alternative?.legs.at(at)?.steps.at(at)?.geometry.coordinates.at(at) ?? [];

  return lon === undefined || lat === undefined ? points.at(at) : { lat, lon };
}
