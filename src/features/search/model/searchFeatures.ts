import {
  markerImageId,
  shapeNameOf,
} from '@features/map/maplibre/overlays/markerImages.js';
import type {
  PointCollection,
  PointProps,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { getNameFromOsmElement } from '@osm/osmNameResolver.js';
import { osmPoiKind } from '@osm/osmPoiKind.js';
import type { OsmMapping } from '@osm/types.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import type { LabelTooltipMode } from '@shared/labelVisibility.js';
import { stringifyFeatureId } from '@shared/types/featureId.js';
import { along } from '@turf/along';
import { bbox } from '@turf/bbox';
import { length } from '@turf/length';
import type {
  Feature,
  Geometry,
  LineString,
  MultiLineString,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from 'geojson';
import type { ReactElement } from 'react';
import type { MarkerType } from '../../objects/model/actions.js';
import {
  type SearchResult,
  type SearchSource,
  sourceNamedSearchSources,
} from './actions.js';

export type SearchFeatureProps = PointProps & {
  /** Wears the selection halo, a line's or an area's; a marker's is its image. */
  active?: boolean;
};

export type ShownResult = {
  result: SearchResult;
  /** The selected feature, its label placed first. */
  selected: boolean;
  /** Wears the halo. */
  active: boolean;
  labelMode?: LabelTooltipMode;
};

type Options = {
  osmMapping: OsmMapping | undefined;
  language: string;
  markerType: MarkerType;
  color: string;
  /** What a place's marker shows. */
  placeIcon: ReactElement;
  /** The name of a source naming its results itself. */
  sourceName: (source: SearchSource) => string | undefined;
  /** A prefix keeping the ids apart from another collection's. */
  idPrefix?: string;
};

type Part = Point | LineString | MultiLineString | Polygon | MultiPolygon;

function* partsOf(geometry: Geometry | null): Generator<Part> {
  if (!geometry) {
    return;
  }

  switch (geometry.type) {
    case 'MultiPoint':
      for (const coordinates of geometry.coordinates) {
        yield { type: 'Point', coordinates };
      }

      return;
    case 'GeometryCollection':
      for (const member of geometry.geometries) {
        yield* partsOf(member);
      }

      return;
    default:
      yield geometry;
  }
}

/** Where a line's or an area's label goes: the longest line's middle, else the box's. */
function labelPoint(parts: Part[]): Position | undefined {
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

const elementTypeOf = (geometry: Geometry | null) =>
  geometry?.type === 'Point'
    ? 'node'
    : geometry?.type === 'LineString'
      ? 'way'
      : 'relation';

/**
 * The search results as `SearchResults` draws them: markers for points, lines
 * and areas as themselves, and a label on its own point for each line or area.
 */
export function searchFeatures(
  shown: ShownResult[],
  {
    osmMapping,
    language,
    markerType,
    color,
    placeIcon,
    sourceName,
    idPrefix = '',
  }: Options,
): PointCollection {
  const shape = shapeNameOf(markerType);

  return {
    type: 'FeatureCollection',
    features: shown.flatMap(({ result, selected, active, labelMode }) => {
      const id = idPrefix + stringifyFeatureId(result.id);

      const isOsm = result.id.type === 'osm';

      const { geojson } = result;

      const ownNames = geojson.type === 'Feature';

      const features =
        geojson.type === 'Feature' ? [geojson] : geojson.features;

      return features.flatMap(
        (feature): Feature<Geometry, SearchFeatureProps>[] => {
          const tags = Object.fromEntries(
            Object.entries(feature.properties ?? {}).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === 'string',
            ),
          );

          const parts = [...partsOf(feature.geometry)];

          const kind = isOsm
            ? osmPoiKind(tags, elementTypeOf(feature.geometry), osmMapping)
            : undefined;

          const name =
            (ownNames && result.displayName) ||
            (isOsm ? getNameFromOsmElement(tags, language) : '') ||
            '';

          const generic =
            (ownNames &&
              (sourceNamedSearchSources.has(result.source)
                ? sourceName(result.source)
                : result.genericName)) ||
            kind?.generic ||
            '';

          const label: Partial<PointProps> =
            labelMode && (name || generic)
              ? {
                  labelMode,
                  labelName: name,
                  labelText: (name && generic ? ' ' : '') + generic,
                  ...(selected && { selected }),
                }
              : {};

          const out: Feature<Geometry, SearchFeatureProps>[] = [];

          const shapes = parts.filter((part) => part.type !== 'Point');

          // One label for the feature, as Leaflet's one tooltip: on its first
          // marker, or else on its line or area.
          let labelled = false;

          for (const part of parts) {
            if (part.type === 'Point') {
              const icon = markerImageId({
                color,
                halo: active ? SELECTION_COLOR : undefined,
                markerType,
                ...(result.source === 'place'
                  ? { faIcon: placeIcon }
                  : { poi: kind?.poi, poiOpacity: 1 }),
              });

              if (icon !== undefined) {
                out.push({
                  type: 'Feature',
                  geometry: part,
                  properties: { id, icon, shape, ...(!labelled && label) },
                });

                labelled = true;
              }
            } else {
              out.push({
                type: 'Feature',
                geometry: part,
                properties: { id, shape: 'none', ...(active && { active }) },
              });
            }
          }

          const at = !labelled && label.labelMode && labelPoint(shapes);

          if (at) {
            out.push({
              type: 'Feature',
              geometry: { type: 'Point', coordinates: at },
              properties: { id, shape: 'none', ...label },
            });
          }

          return out;
        },
      );
    }),
  };
}
