import { localProfile } from '@features/elevationChart/localProfile.js';
import type { ElevationProfilePoint } from '@features/elevationChart/model/reducer.js';
import { profilePointAtDistance } from '@features/elevationChart/profilePoint.js';
import {
  type ElevationWindows,
  smoothElevation,
} from '@shared/elevationSmoothing.js';
import { cumulativeDistances, segmentAt } from '@shared/geoutils.js';
import { lineString } from '@turf/helpers';
import type { Feature, LineString } from 'geojson';
import type { Alternative } from './actions.js';
import { flattenSteps } from './routeGeometry.js';
import { type RouteStop, timedPositions } from './schedule.js';
import { flattenLevelledSpans, levelSpans } from './structureElevation.js';

/**
 * The route's profile from what is at hand: its render line, else the router's
 * own elevation corrected as that line is.
 */
export function routeProfile(
  alternative: Alternative,
  renderGeojson: Feature<LineString> | null,
  windows: ElevationWindows,
): ElevationProfilePoint[] {
  const { coordinates, spans } = flattenLevelledSpans(alternative);

  if (!renderGeojson && coordinates.length < 2) {
    return [];
  }

  return localProfile(
    renderGeojson ??
      smoothElevation(levelSpans(lineString(coordinates), spans), windows),
  ).points;
}

// The profile's distances and the legs' are summed apart.
const SLACK_METERS = 0.01;

/** Metres climbed and descended. */
export type Climb = { up: number; down: number };

export type RouteHeight = {
  /** Undefined where unknown. */
  ele: number | undefined;
  /** From the start, over what is known. */
  climb: Climb;
  /** How many of the profile's points up to here have no elevation. */
  unknown: number;
};

/**
 * The heights at the start and at the end of each leg: `[i + 1]` is leg `i`'s.
 * None where nothing of the route has an elevation.
 */
export function routeHeights(
  alternative: Alternative,
  profile: ElevationProfilePoint[],
): RouteHeight[] {
  if (!profile.some(({ ele }) => Number.isFinite(ele))) {
    return [];
  }

  const { coordinates, steps } = flattenSteps(alternative);

  const cum = cumulativeDistances(coordinates);

  const unknown = profile.flatMap(({ ele, distance }) =>
    Number.isFinite(ele) ? [] : [distance],
  );

  const heightAt = (meters: number): RouteHeight => {
    const point = profilePointAtDistance(profile, meters);

    return {
      ele: point && Number.isFinite(point.ele) ? point.ele : undefined,
      climb: { up: point?.climbUp ?? 0, down: point?.climbDown ?? 0 },
      unknown: unknown.filter((distance) => distance <= meters + SLACK_METERS)
        .length,
    };
  };

  const heights = [heightAt(0)];

  let stepCount = 0;

  let end = 0;

  for (const leg of alternative.legs) {
    for (const _ of leg.steps) {
      end = steps[stepCount++]?.indices.at(-1) ?? end;
    }

    heights.push(heightAt(cum[end] ?? 0));
  }

  return heights;
}

/** The climb between two of {@link routeHeights}, where all of it is known. */
export function climbBetween(
  heights: readonly RouteHeight[],
  from: number,
  to: number,
): Climb | undefined {
  const a = heights[from];

  const b = heights[to];

  return a?.ele !== undefined && b && a.unknown === b.unknown
    ? { up: b.climb.up - a.climb.up, down: b.climb.down - a.climb.down }
    : undefined;
}

/**
 * Seconds from the departure to a distance along the route, stops included;
 * undefined where the router gave no duration.
 */
export function routeClock(
  alternative: Alternative,
  stops: readonly (RouteStop | undefined)[],
  departure: number | undefined,
): (meters: number) => number | undefined {
  const positions = timedPositions(alternative, stops, departure);

  // Not the positions' own metres, which leave out the jumps between steps
  // that the profile counts.
  const cum = cumulativeDistances(positions.map(({ lat, lon }) => [lon, lat]));

  return (meters) => {
    if (positions.length < 2) {
      return undefined;
    }

    const { i, f } = segmentAt(cum, meters);

    const a = positions[i - 1]!.seconds;

    const seconds = a + (positions[i]!.seconds - a) * f;

    return Number.isFinite(seconds) ? seconds : undefined;
  };
}
