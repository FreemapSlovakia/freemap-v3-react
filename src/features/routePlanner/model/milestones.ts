import { bearing } from '@turf/bearing';
import { destination } from '@turf/destination';
import { distance } from '@turf/distance';
import { lineString, point } from '@turf/helpers';
import { length } from '@turf/length';
import type { Feature, Point, Position } from 'geojson';
import type { Alternative } from './actions.js';
import { alternativeCoordinates } from './routeGeometry.js';

function pctSeq(step: number) {
  const arr: number[] = [];

  for (let n = step; n < 100; n += step) {
    arr.push(n);
  }

  return arr;
}

/**
 * The places ascending distances (km, over zero) along a line, as turf's
 * `along` gives each, found in one pass.
 */
export function pointsAlong(
  coordinates: Position[],
  distances: number[],
): Feature<Point>[] {
  let i = 0;

  let travelled = 0;

  return distances.map((at) => {
    while (travelled < at && i < coordinates.length - 1) {
      travelled += distance(coordinates[i]!, coordinates[i + 1]!);

      i++;
    }

    const here = coordinates[i]!;

    return travelled > at
      ? destination(
          here,
          at - travelled,
          bearing(here, coordinates[i - 1]!) - 180,
        )
      : point(here);
  });
}

/**
 * Marks along the route, labelled by their kilometre (`abs`) or percentage
 * (`rel`), spaced for the zoom.
 */
export function routeMilestones(
  alternative: Alternative | undefined,
  mode: 'abs' | 'rel' | false | null | undefined,
  zoom: number,
): Feature<Point, { label: number }>[] {
  if (!mode || !alternative) {
    return [];
  }

  const coordinates = alternativeCoordinates(alternative);

  // a route between identical points has no line to mark
  if (coordinates.length < 2) {
    return [];
  }

  const len = length(lineString(coordinates));

  if (len <= 0) {
    return [];
  }

  const marks = (labels: number[], kmPerLabel: number) =>
    pointsAlong(
      coordinates,
      labels.map((label) => kmPerLabel * label),
    ).map((mark, i) => ({ ...mark, properties: { label: labels[i]! } }));

  if (mode === 'abs') {
    const step =
      zoom > 13
        ? 1
        : zoom > 12
          ? 2
          : zoom > 10
            ? 5
            : zoom > 9
              ? 10
              : zoom > 8
                ? 20
                : zoom > 7
                  ? 25
                  : 50;

    const labels: number[] = [];

    for (let d = step; d < len; d += step) {
      labels.push(d);
    }

    return marks(labels, 1);
  }

  const pxLen = (len * 2 ** zoom) / 1000;

  const q = 50;

  const steps =
    pxLen < q
      ? pctSeq(50)
      : pxLen < q * 2
        ? pctSeq(25)
        : pxLen < q * 5
          ? pctSeq(10)
          : pxLen < q * 10
            ? pctSeq(5)
            : pxLen < q * 25
              ? pctSeq(2)
              : pctSeq(1);

  return marks(steps, len / 100);
}
