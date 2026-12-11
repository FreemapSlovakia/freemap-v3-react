import { along } from '@turf/along';
import { bbox } from '@turf/bbox';
import { length } from '@turf/length';
import type { Feature, Geometry, LineString, Position } from 'geojson';

/** Where a line's or an area's label goes: the longest line's middle, else the box's. */
export function labelPoint(parts: Geometry[]): Position | undefined {
  const lines = parts
    .flatMap((part) =>
      part.type === 'LineString'
        ? [part.coordinates]
        : part.type === 'MultiLineString'
          ? part.coordinates
          : [],
    )
    .filter((coordinates) => coordinates.length > 1);

  if (lines.length) {
    const longest = lines
      .map((coordinates) => {
        const line: Feature<LineString> = {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates },
        };

        return { line, km: length(line) };
      })
      .reduce((a, b) => (b.km > a.km ? b : a));

    return along(longest.line, longest.km / 2).geometry.coordinates;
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
