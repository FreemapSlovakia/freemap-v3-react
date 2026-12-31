import type { MapFeature } from '@features/map/mapController.js';
import { labelPoint } from '@features/map/maplibre/overlays/labelPoint.js';
import {
  lineDashArray,
  wholeDashArray,
} from '@features/map/maplibre/overlays/lineStyle.js';
import {
  markerImageId,
  shapeNameOf,
} from '@features/map/maplibre/overlays/markerImages.js';
import type {
  PointCollection,
  PointProps,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import type { MarkerIconProps } from '@shared/components/MarkerIcon.js';
import { linesOfGeometry } from '@shared/geoutils.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import type { LabelTooltipMode } from '@shared/labelVisibility.js';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, Geometry, Position } from 'geojson';
import { handleOf } from '../vertexHandle.js';
import type {
  LineEntry,
  PointEntry,
  PolygonEntry,
  ShapeStyle,
} from './renderEntries.js';

/** A line or area's paint, as MapLibre takes it. */
type ShapeProps = {
  color: string;
  opacity: number;
  fill: string;
  fillOpacity: number;
  width: number;
  /** In line widths; unset for a solid line. */
  dash?: number[];
  cap: ShapeStyle['lineCap'];
  join: ShapeStyle['lineJoin'];
};

export type DataViewerProps = PointProps &
  Partial<ShapeProps> & {
    kind: 'line' | 'area' | 'halo' | 'hole' | 'point';
    /** Drawn by the colorize layers instead. */
    colorized?: boolean;
    /** Of `shapeLevels`; a line's or an area's. */
    level?: number;
  };

/** The data viewer's source on the MapLibre map, its layers' prefix. */
export const DATA_VIEWER_SOURCE = 'fm-data-viewer';

/** `featureIndex`, or `featureIndex:part` for a hole picked by its outline. */
export const featureId = (featureIndex: number, part?: number) =>
  part === undefined ? String(featureIndex) : `${featureIndex}:${part}`;

export function parseFeatureId(id: string): {
  featureIndex: number;
  part?: number;
} {
  const [index, part] = id.split(':');

  return {
    featureIndex: Number(index),
    ...(part !== undefined && { part: Number(part) }),
  };
}

/** The index of the loaded feature this map feature draws, if it is one. */
export const loadedFeatureOf = (
  feature: MapFeature | undefined,
): number | undefined =>
  feature?.source === DATA_VIEWER_SOURCE
    ? parseFeatureId(feature.id).featureIndex
    : undefined;

/** The lines of this map feature as stored, without the points added to draw it. */
export function storedLinesOf(
  features: Feature[] | undefined,
  id: string,
): Position[][] | undefined {
  const { featureIndex, part } = parseFeatureId(id);

  const geometry = features?.[featureIndex]?.geometry;

  const lines = geometry ? linesOfGeometry(geometry) : [];

  return part === undefined ? lines : lines.slice(part, part + 1);
}

/** What a point drawn on this feature doesn't snap to: its own shape. */
export const ownShape =
  (index: number | null | undefined) =>
  (feature: MapFeature): boolean =>
    typeof index === 'number' && loadedFeatureOf(feature) === index;

/**
 * Where the context menu puts a point of this feature: the place clicked where
 * the menu is snapped to the very same feature.
 */
export const placeForPointOf = (
  index: number | undefined,
  feature: MapFeature | undefined,
  at: LatLon,
): LatLon =>
  index !== undefined &&
  (handleOf(feature)?.index ?? loadedFeatureOf(feature)) === index
    ? (feature?.clicked ?? at)
    : at;

const shapeProps = (style: ShapeStyle): ShapeProps => {
  const dash = lineDashArray(style.dashArray, style.width, style.lineCap);

  return {
    color: style.strokeColor,
    opacity: style.strokeOpacity,
    fill: style.fillColor,
    fillOpacity: style.fillOpacity,
    width: style.width,
    ...(dash && { dash: wholeDashArray(dash) }),
    cap: style.lineCap,
    join: style.lineJoin,
  };
};

type Options = {
  lines: LineEntry[];
  polygons: PolygonEntry[];
  points: PointEntry[];
  /** Per source feature. */
  labels: (string | undefined)[];
  labelModeOf: (featureIndex: number) => LabelTooltipMode | undefined;
  selectedIndex: number | undefined;
  /** A selected hole, which wears the halo instead of its polygon. */
  selectedHole: number | undefined;
  /** The features whose lines are drawn colorized, which the lines' own layers leave out. */
  colorized: ReadonlySet<number>;
  /** `shapeLevels` of the lines and polygons. */
  levels: ReadonlyMap<number, number>;
  waypointLook: (point: PointEntry) => MarkerIconProps;
};

/**
 * The loaded data as drawn: lines and areas in their own
 * styles, waypoints as markers, labels on their own points, the selected
 * feature ringed (`halo`), and holes' outlines to be picked by (`hole`). All
 * of a feature share its id, so hovering any part shows its label.
 */
export function dataViewerFeatures({
  lines,
  polygons,
  points,
  labels,
  labelModeOf,
  selectedIndex,
  selectedHole,
  colorized,
  levels,
  waypointLook,
}: Options): PointCollection {
  const features: Feature<Geometry, DataViewerProps>[] = [];

  const labelled = new Map<number, Geometry[]>();

  const labelOn = (featureIndex: number, geometry: Geometry) => {
    labelled.set(featureIndex, [
      ...(labelled.get(featureIndex) ?? []),
      geometry,
    ]);
  };

  for (const { featureIndex, coords, style, labelled: longest } of lines) {
    const selected = featureIndex === selectedIndex;

    const area = style.type === 'polygon';

    const geometry: Geometry = area
      ? { type: 'Polygon', coordinates: [coords] }
      : { type: 'LineString', coordinates: coords };

    features.push({
      type: 'Feature',
      geometry,
      properties: {
        id: featureId(featureIndex),
        shape: 'none',
        kind: area ? 'area' : 'line',
        ...shapeProps(style),
        level: levels.get(featureIndex) ?? 0,
        ...(selected && { selected }),
        ...(colorized.has(featureIndex) && { colorized: true }),
      },
    });

    if (longest) {
      labelOn(featureIndex, { type: 'LineString', coordinates: coords });
    }
  }

  for (const { featureIndex, rings, style, editable } of polygons) {
    const selected = featureIndex === selectedIndex;

    const props = shapeProps(style);

    features.push({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: rings },
      properties: {
        id: featureId(featureIndex),
        shape: 'none',
        kind: 'area',
        ...props,
        level: levels.get(featureIndex) ?? 0,
        // A picked hole is the ring that wears the halo.
        ...(selected && selectedHole === undefined && { selected }),
      },
    });

    // The fill lets clicks through its holes, so each has an outline to be
    // picked by.
    for (const [j, ring] of (editable ? rings.slice(1) : []).entries()) {
      const hole = j + 1;

      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: ring },
        properties: {
          id: featureId(featureIndex, hole),
          shape: 'none',
          kind: selected && selectedHole === hole ? 'halo' : 'hole',
          width: props.width,
          level: levels.get(featureIndex) ?? 0,
        },
      });
    }

    labelOn(featureIndex, { type: 'Polygon', coordinates: rings });
  }

  // A layer draws in the data's order: the loaded one, lines and areas mixed.
  features.sort(
    (a, b) =>
      parseFeatureId(a.properties.id).featureIndex -
      parseFeatureId(b.properties.id).featureIndex,
  );

  for (const [featureIndex, geometries] of labelled) {
    const label = labels[featureIndex];

    const labelMode = labelModeOf(featureIndex);

    const at = label && labelMode && labelPoint(geometries);

    if (at) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: at },
        properties: {
          id: featureId(featureIndex),
          shape: 'none',
          kind: 'point',
          labelMode,
          labelText: label,
          ...(featureIndex === selectedIndex && { selected: true }),
        },
      });
    }
  }

  for (const point of points) {
    const { featureIndex, lat, lon } = point;

    const selected = featureIndex === selectedIndex;

    const look = waypointLook(point);

    const icon = markerImageId({
      ...look,
      // Selection is the ring, so the waypoint keeps its own color.
      halo: selected ? SELECTION_COLOR : undefined,
    });

    if (icon === undefined) {
      continue;
    }

    const label = labels[featureIndex];

    const labelMode = labelModeOf(featureIndex);

    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: {
        id: featureId(featureIndex),
        icon,
        shape: shapeNameOf(look.markerType),
        kind: 'point',
        order: featureIndex,
        ...(selected && { selected }),
        ...(label && labelMode && { labelMode, labelText: label }),
      },
    });
  }

  return { type: 'FeatureCollection', features };
}
