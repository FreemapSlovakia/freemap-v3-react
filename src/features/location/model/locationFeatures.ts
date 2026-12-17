import { circlePolygon } from '@shared/circlePolygon.js';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson';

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
