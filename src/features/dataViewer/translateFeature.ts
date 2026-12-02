import { PATH_DETAILS_PROP } from '@shared/colorizers/colorize.js';
import { bbox } from '@turf/bbox';
import { destination } from '@turf/destination';
import { toMercator, toWgs84 } from '@turf/projection';
import type { Feature, Geometry, Position } from 'geojson';

/** A shift in Web Mercator metres, so a dragged shape lands as it was drawn on screen. */
export type MercatorOffset = { x: number; y: number };

/** The offset taking `from` to `to`. */
export function mercatorOffset(from: Position, to: Position): MercatorOffset {
  const [x0, y0] = toMercator(from);

  const [x1, y1] = toMercator(to);

  return { x: x1! - x0!, y: y1! - y0! };
}

/** Web Mercator metres per screen pixel at `zoom`. */
export function mercatorPerPixel(zoom: number): number {
  return (2 * Math.PI * 6378137) / (256 * 2 ** zoom);
}

/** The offset that moves `feature`'s centre `meters` along `azimuth`. */
export function offsetByDistance(
  feature: Feature,
  meters: number,
  azimuth: number,
): MercatorOffset | undefined {
  const [minX, minY, maxX, maxY] = bbox(feature);

  if (!Number.isFinite(minX)) {
    return undefined;
  }

  const centre = [(minX + maxX) / 2, (minY + maxY) / 2];

  return mercatorOffset(
    centre,
    destination(centre, meters, azimuth, { units: 'meters' }).geometry
      .coordinates,
  );
}

function mapPositions(
  geometry: Geometry,
  fn: (p: Position) => Position,
): Geometry {
  switch (geometry.type) {
    case 'Point':
      return { ...geometry, coordinates: fn(geometry.coordinates) };

    case 'MultiPoint':
    case 'LineString':
      return { ...geometry, coordinates: geometry.coordinates.map(fn) };

    case 'MultiLineString':
    case 'Polygon':
      return {
        ...geometry,
        coordinates: geometry.coordinates.map((part) => part.map(fn)),
      };

    case 'MultiPolygon':
      return {
        ...geometry,
        coordinates: geometry.coordinates.map((polygon) =>
          polygon.map((ring) => ring.map(fn)),
        ),
      };

    case 'GeometryCollection':
      return {
        ...geometry,
        geometries: geometry.geometries.map((g) => mapPositions(g, fn)),
      };
  }
}

/**
 * The feature shifted by `offset`. Per-point channels stay with their
 * vertices; elevation and path details go, as they were of where it stood.
 */
export function translateFeature(
  feature: Feature,
  offset: MercatorOffset,
): Feature {
  const { [PATH_DETAILS_PROP]: _details, ...properties } =
    feature.properties ?? {};

  return {
    ...feature,
    properties: feature.properties && properties,
    geometry: mapPositions(feature.geometry, (p) => {
      const [x, y] = toMercator([p[0]!, p[1]!]);

      return toWgs84([x! + offset.x, y! + offset.y]);
    }),
  };
}
