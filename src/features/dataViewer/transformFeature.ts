import { PATH_DETAILS_PROP } from '@shared/colorizers/colorize.js';
import { bbox } from '@turf/bbox';
import { destination } from '@turf/destination';
import { toMercator, toWgs84 } from '@turf/projection';
import type { Feature, Geometry, Position } from 'geojson';

/**
 * An affine map of Web Mercator metres, `[a, b, c, d, e, f]`: x' = ax + by + e,
 * y' = cx + dy + f. In Mercator, so a shape lands as it was dragged on screen.
 */
export type Affine = [number, number, number, number, number, number];

/** What a drag of a feature does while transforming is armed. */
export type TransformOp = 'move' | 'rotate' | 'scale';

/** The shift taking `from` to `to`. */
export function translation(from: Position, to: Position): Affine {
  const [x0, y0] = toMercator(from);

  const [x1, y1] = toMercator(to);

  return [1, 0, 0, 1, x1! - x0!, y1! - y0!];
}

/** A turn clockwise by `degrees` and a resize by `factor`, about `pivot`. */
export function rotationScaling(
  pivot: Position,
  degrees: number,
  factor: number,
): Affine {
  const [px, py] = toMercator(pivot) as [number, number];

  const rad = (degrees * Math.PI) / 180;

  const cos = Math.cos(rad) * factor;

  const sin = Math.sin(rad) * factor;

  // Clockwise with y pointing north.
  return [
    cos,
    sin,
    -sin,
    cos,
    px - cos * px - sin * py,
    py + sin * px - cos * py,
  ];
}

/** A flip left to right, across the north–south line through `pivot`. */
export function mirroring(pivot: Position): Affine {
  const [px] = toMercator(pivot) as [number, number];

  return [-1, 0, 0, 1, 2 * px, 0];
}

/** Web Mercator metres per screen pixel at `zoom`. */
export function mercatorPerPixel(zoom: number): number {
  return (2 * Math.PI * 6378137) / (256 * 2 ** zoom);
}

/** The feature's bounding box, `[west, south, east, north]`, if it has one. */
export function featureBounds(
  feature: Feature,
): [number, number, number, number] | undefined {
  const [w, s, e, n] = bbox(feature);

  return Number.isFinite(w) ? [w, s, e, n] : undefined;
}

/** The centre of the feature's bounding box, what it turns and resizes about. */
export function featureCentre(feature: Feature): Position | undefined {
  const bounds = featureBounds(feature);

  return bounds && [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2];
}

/** The shift that moves `feature`'s centre `meters` along `azimuth`. */
export function shiftByDistance(
  feature: Feature,
  meters: number,
  azimuth: number,
): Affine | undefined {
  const centre = featureCentre(feature);

  return (
    centre &&
    translation(
      centre,
      destination(centre, meters, azimuth, { units: 'meters' }).geometry
        .coordinates,
    )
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

/** One position mapped by `m`, without its elevation. */
export function transformPosition(
  [lon, lat]: Position,
  [a, b, c, d, e, f]: Affine,
): Position {
  const [x, y] = toMercator([lon!, lat!]) as [number, number];

  return toWgs84([a * x + b * y + e, c * x + d * y + f]);
}

/**
 * The feature mapped by `m`. Per-point channels stay with their vertices;
 * elevation and path details go, as they were of where it stood.
 */
export function transformFeature(feature: Feature, m: Affine): Feature {
  const { [PATH_DETAILS_PROP]: _details, ...properties } =
    feature.properties ?? {};

  const geometry = mapPositions(feature.geometry, (p) =>
    transformPosition(p, m),
  );

  // A mirror turns every ring the other way; turned back, outer rings keep
  // the right-hand rule GeoJSON asks for.
  const flips = m[0] * m[3] - m[1] * m[2] < 0;

  return {
    ...feature,
    properties: feature.properties && properties,
    geometry: flips ? rewound(geometry) : geometry,
  };
}

function rewound(geometry: Geometry): Geometry {
  switch (geometry.type) {
    case 'Polygon':
      return {
        ...geometry,
        coordinates: geometry.coordinates.map((ring) => ring.toReversed()),
      };

    case 'MultiPolygon':
      return {
        ...geometry,
        coordinates: geometry.coordinates.map((polygon) =>
          polygon.map((ring) => ring.toReversed()),
        ),
      };

    default:
      return geometry;
  }
}
