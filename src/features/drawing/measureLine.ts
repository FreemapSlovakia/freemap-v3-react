import { area } from '@turf/area';
import { lineString, polygon } from '@turf/helpers';
import { length } from '@turf/length';
import type { Position } from 'geojson';

/** Square metres enclosed, holes taken off; none while still being drawn. */
export function ringsArea(rings: Position[][]): number {
  // turf throws on a ring of fewer than three points (four closed).
  return (rings[0]?.length ?? 0) < 4 ? 0 : area(polygon(rings, {}));
}

/** A polygon's area (m²) and perimeter (m), its unfinished rings left out. */
export function polygonMeasures(coordinates: Position[][]) {
  const rings = coordinates.filter((ring) => ring.length > 3);

  return { area: ringsArea(rings), perimeter: ringsPerimeter(rings) };
}

/** Metres around, every ring counted. */
export function ringsPerimeter(rings: Position[][]): number {
  return rings.reduce(
    (sum, ring) => sum + length(lineString(ring), { units: 'meters' }),
    0,
  );
}
