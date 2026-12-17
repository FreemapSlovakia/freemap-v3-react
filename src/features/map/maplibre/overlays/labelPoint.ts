import { lineSegments } from '@shared/geoutils.js';
import { longestLineMiddle } from '@shared/longestLineMiddle.js';
import { bbox } from '@turf/bbox';
import type { Geometry, Position } from 'geojson';

/** Where a line's or an area's label goes: the longest line's middle, else the box's. */
export function labelPoint(parts: Geometry[]): Position | undefined {
  const middle = longestLineMiddle(
    parts.flatMap((part) =>
      part.type === 'LineString' || part.type === 'MultiLineString'
        ? lineSegments(part)
        : [],
    ),
  );

  if (middle) {
    return middle;
  }

  const areas = parts.filter((part) => part.type !== 'Point');

  if (!areas.length) {
    return undefined;
  }

  const [w, s, e, n] = bbox({ type: 'GeometryCollection', geometries: areas });

  // An area without coordinates has an infinite box.
  return [w, s, e, n].every(Number.isFinite)
    ? [(w + e) / 2, (s + n) / 2]
    : undefined;
}
