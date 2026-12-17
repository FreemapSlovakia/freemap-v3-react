import { destination } from '@turf/destination';
import type { Polygon } from 'geojson';
import type { LatLon } from './types/common.js';

/** Enough that the circle reads round at any zoom it is drawn at. */
const STEPS = 64;

/** The ground within `radius` meters of `center`, as a polygon. */
export function circlePolygon(center: LatLon, radius: number): Polygon {
  const origin = [center.lon, center.lat];

  const ring = Array.from(
    { length: STEPS },
    (_, i) =>
      destination(origin, radius, (i * 360) / STEPS, { units: 'meters' })
        .geometry.coordinates,
  );

  return { type: 'Polygon', coordinates: [[...ring, ring[0]!]] };
}
