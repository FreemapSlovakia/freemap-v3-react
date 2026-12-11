import type { LatLon } from '@shared/types/common.js';
import { destination } from '@turf/destination';
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson';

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

export type LocationKind = 'accuracy' | 'position';

/**
 * The located position and the circle its `accuracy` (the radius of the
 * 95%-confidence circle) spans, each told by its `kind`.
 */
export function locationFeatures(
  location: LatLon & { accuracy: number },
): FeatureCollection<Polygon | Point, { kind: LocationKind }> {
  const accuracy: Feature<Polygon, { kind: LocationKind }> = {
    type: 'Feature',
    geometry: circlePolygon(location, location.accuracy),
    properties: { kind: 'accuracy' },
  };

  const position: Feature<Point, { kind: LocationKind }> = {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [location.lon, location.lat] },
    properties: { kind: 'position' },
  };

  return { type: 'FeatureCollection', features: [accuracy, position] };
}
