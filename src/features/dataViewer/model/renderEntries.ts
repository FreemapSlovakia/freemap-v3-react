import type { DrawingStyle } from '@features/drawing/model/reducers/drawingSettingsReducer.js';
import { splitColorAlpha } from '@shared/colorAlpha.js';
import { cumulativeDistances } from '@shared/geoutils.js';
import { lineStyleFromProperties } from '@shared/styleFromProperties.js';
import { flatten } from '@turf/flatten';
import type {
  Feature,
  FeatureCollection,
  GeoJsonProperties,
  Geometry,
  Position,
} from 'geojson';

// Fallback fill opacity, used only when no fill color is resolvable at all
// (e.g. the user cleared drawingFillColor). Passing an explicit number is
// required: Leaflet's `setOptions` copies `fillOpacity: undefined` over its own
// 0.2 default, which renders the fill fully opaque.
const defaultFillOpacity = 0.2;

/** A line or area as drawn: its stroke and fill, defaults filled in. */
export type ShapeStyle = {
  strokeColor: string;
  strokeOpacity: number;
  fillColor: string;
  fillOpacity: number;
  width: number;
  dashArray: number[];
  lineCap: DrawingStyle['lineCap'];
  lineJoin: DrawingStyle['lineJoin'];
};

/** One segment of a line-like feature, as the data viewer draws it. */
export type LineEntry = {
  featureIndex: number;
  /** The longest segment of its feature, which a permanent label goes on. */
  labelled: boolean;
  coords: Position[];
  style: ShapeStyle & { type: 'polygon' | 'line' };
};

/** One polygon of a polygon feature: [outer ring, ...holes]. */
export type PolygonEntry = {
  featureIndex: number;
  rings: Position[][];
  style: ShapeStyle;
  /** A polygon of its own rather than one of a multi-polygon. */
  editable: boolean;
};

export type PointEntry = {
  lat: number;
  lon: number;
  featureIndex: number;
  properties: GeoJsonProperties;
  /** A point of its own rather than one of a multi-point. */
  movable: boolean;
};

/** The line segments a geometry draws, a collection's members' included. */
export function lineCoordinates(geometry: Geometry | null): Position[][] {
  switch (geometry?.type) {
    case 'LineString':
      return [geometry.coordinates];

    case 'MultiLineString':
      return geometry.coordinates;

    case 'GeometryCollection':
      return geometry.geometries.flatMap(lineCoordinates);

    default:
      return [];
  }
}

function shapeStyle(
  properties: GeoJsonProperties,
  closed: boolean,
  defaultStyle: DrawingStyle,
) {
  const style = lineStyleFromProperties(properties, closed);

  const stroke = splitColorAlpha(style.color ?? defaultStyle.color);

  // With no explicit fill, the default fill, so an unstyled imported polygon
  // looks semitransparent rather than a solid blob.
  const fillSpec = style.fillColor ?? defaultStyle.fillColor;

  const fill = splitColorAlpha(fillSpec ?? style.color ?? defaultStyle.color);

  return {
    type: style.type,
    strokeColor: stroke.color,
    strokeOpacity: stroke.opacity,
    fillColor: fill.color,
    fillOpacity: fillSpec ? fill.opacity : defaultFillOpacity,
    width: style.width ?? defaultStyle.width,
    dashArray: style.dashArray ?? defaultStyle.dashArray,
    lineCap: style.lineCap ?? defaultStyle.lineCap,
    lineJoin: style.lineJoin ?? defaultStyle.lineJoin,
  };
}

/**
 * Line-like features as per-segment entries, each keeping its source feature's
 * index so a click selects that whole track and the selected one is ringed (a
 * `MultiLineString` is one track over several segments). A closed styled ring
 * is an area.
 */
export function lineEntries(
  track: FeatureCollection,
  defaultStyle: DrawingStyle,
  featureColors: (string | undefined)[] | null | undefined,
): LineEntry[] {
  return track.features.flatMap((feature, featureIndex) => {
    // A collection's lines too, as the polygons and points open it.
    const segments = lineCoordinates(feature.geometry);

    if (segments.length === 0) {
      return [];
    }

    // A permanent label goes on the longest segment only, not a stray
    // fragment; a hover label stays on every segment.
    const lengths =
      segments.length > 1
        ? segments.map((s) => cumulativeDistances(s).at(-1) ?? 0)
        : [0];

    const labelledIndex = lengths.indexOf(Math.max(...lengths));

    const category = featureColors?.[featureIndex];

    return segments.map((coords, segmentIndex) => {
      const closed =
        coords.length > 2 &&
        coords[0]![0] === coords.at(-1)![0] &&
        coords[0]![1] === coords.at(-1)![1];

      const { type, ...style } = shapeStyle(
        feature.properties,
        closed,
        defaultStyle,
      );

      return {
        featureIndex,
        labelled: segmentIndex === labelledIndex,
        coords,
        style: {
          ...style,
          type: type === 'polygon' ? 'polygon' : 'line',
          ...(category && { strokeColor: category, fillColor: category }),
        },
      };
    });
  });
}

/**
 * Native polygons (an imported .geojson) and standalone points (GPX `<wpt>`),
 * in one pass: `flatten` splits Multi* and opens a GeometryCollection, and the
 * source feature index rides along so a click selects the whole feature.
 */
export function polygonAndPointEntries(
  track: FeatureCollection,
  defaultStyle: DrawingStyle,
  featureColors: (string | undefined)[] | null | undefined,
): [PolygonEntry[], PointEntry[]] {
  const polygons: PolygonEntry[] = [];

  const points: PointEntry[] = [];

  for (const [featureIndex, feature] of track.features.entries()) {
    for (const part of flatten(feature as Feature).features) {
      const geom = part.geometry;

      if (geom.type === 'Point') {
        points.push({
          lat: geom.coordinates[1]!,
          lon: geom.coordinates[0]!,
          featureIndex,
          properties: feature.properties,
          movable: feature.geometry.type === 'Point',
        });

        continue;
      }

      if (geom.type === 'Polygon') {
        const { type: _, ...style } = shapeStyle(
          feature.properties,
          true,
          defaultStyle,
        );

        const category = featureColors?.[featureIndex];

        polygons.push({
          featureIndex,
          rings: geom.coordinates,
          style: {
            ...style,
            ...(category && { strokeColor: category, fillColor: category }),
          },
          editable: feature.geometry.type === 'Polygon',
        });
      }
    }
  }

  return [polygons, points];
}
