import { along } from '@turf/along';
import { lineString } from '@turf/helpers';
import { length } from '@turf/length';
import type { Feature, Point } from 'geojson';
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

  const line = lineString(coordinates);

  const len = length(line);

  if (len <= 0) {
    return [];
  }

  const at = (distance: number, label: number) => {
    const milestone = along(line, distance);

    return { ...milestone, properties: { label } };
  };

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

    const milestones = [];

    for (let d = step; d < len; d += step) {
      milestones.push(at(d, d));
    }

    return milestones;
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

  return steps.map((pct) => at((len / 100) * pct, pct));
}
