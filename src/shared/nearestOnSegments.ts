import type { Position } from 'geojson';
import { nearLon } from './geoutils.js';
import { clamp } from './mathUtils.js';
import type { LatLon } from './types/common.js';
import { METRES_PER_DEGREE, project, unproject } from './webMercator.js';

export type SegmentSpot = {
  segmentIndex: number;
  /** Where in the segment `insert` goes. */
  pointIndex: number;
  insert: Position;
};

/**
 * The place on these lines nearest the given one, as a vertex to insert, its
 * elevation between its neighbours'.
 */
export function nearestOnSegments(
  segments: readonly Position[][],
  { lat, lon }: LatLon,
): SegmentSpot | null {
  let best: SegmentSpot | null = null;

  let bestDistance = Number.POSITIVE_INFINITY;

  for (const [segmentIndex, segment] of segments.entries()) {
    for (let i = 1; i < segment.length; i++) {
      const [lonA, latA, eleA] = segment[i - 1]! as [number, number, number?];

      const [lonB, latB, eleB] = segment[i]! as [number, number, number?];

      const near = nearLon(lon, lonA);

      // Spares projecting what is surely farther, on a line of many points.
      const gapX = Math.max(
        0,
        Math.min(lonA, lonB) - near,
        near - Math.max(lonA, lonB),
      );

      const gapY = Math.max(
        0,
        Math.min(latA, latB) - lat,
        lat - Math.max(latA, latB),
      );

      if ((gapX ** 2 + gapY ** 2) * METRES_PER_DEGREE ** 2 >= bestDistance) {
        continue;
      }

      // In Mercator, where the map draws a segment straight.
      const a = project({ lat: latA, lon: lonA });

      const b = project({ lat: latB, lon: lonB });

      const p = project({ lat, lon: near });

      const dx = b.x - a.x;

      const dy = b.y - a.y;

      const t = clamp(
        ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
        0,
        1,
      );

      const distance = (p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2;

      if (distance < bestDistance) {
        bestDistance = distance;

        best = {
          segmentIndex,
          pointIndex: i,
          insert: [
            lonA + t * (lonB - lonA),
            unproject({ x: 0, y: a.y + t * dy }).lat,
            ...(eleA === undefined || eleB === undefined
              ? []
              : [eleA + t * (eleB - eleA)]),
          ],
        };
      }
    }
  }

  return best;
}
