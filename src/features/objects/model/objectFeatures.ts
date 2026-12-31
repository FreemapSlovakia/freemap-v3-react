import type { MapFeature } from '@features/map/mapController.js';
import {
  markerImageId,
  shapeNameOf,
} from '@features/map/maplibre/overlays/markerImages.js';
import type {
  PointCollection,
  PointProps,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { getNameFromOsmElement } from '@osm/osmNameResolver.js';
import { osmKindSpecificity, osmPoiKind } from '@osm/osmPoiKind.js';
import type { OsmMapping } from '@osm/types.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import {
  type LabelVisibility,
  labelTooltipMode,
} from '@shared/labelVisibility.js';
import {
  featureIdsEqual,
  type OsmFeatureId,
  stringifyFeatureId,
} from '@shared/types/featureId.js';
import type { MarkerType, ObjectsResult } from './actions.js';

export const OBJECTS_SOURCE = 'fm-objects';

/** The object this map feature draws, if it is one. */
export const objectOf = (
  objects: ObjectsResult[],
  feature: MapFeature | undefined,
): ObjectsResult | undefined =>
  feature?.source === OBJECTS_SOURCE
    ? objects.find(({ id }) => stringifyFeatureId(id) === feature.id)
    : undefined;

type Options = {
  osmMapping: OsmMapping;
  language: string;
  markerType: MarkerType;
  color: string;
  selectedId: OsmFeatureId | null;
  labelVisibility: LabelVisibility;
  labelsZoomedIn: boolean;
  /** An `ele` tag as shown, unit included. */
  formatEle: (ele: number) => string;
};

/** The objects as drawn, for `PointsOverlay`. */
export function objectFeatures(
  objects: ObjectsResult[],
  {
    osmMapping,
    language,
    markerType,
    color,
    selectedId,
    labelVisibility,
    labelsZoomedIn,
    formatEle,
  }: Options,
): PointCollection {
  return {
    type: 'FeatureCollection',
    features: objects.flatMap(({ id, coords, tags }) => {
      const { poi, generic } = osmPoiKind(tags, id.elementType, osmMapping);

      const selected = Boolean(selectedId && featureIdsEqual(selectedId, id));

      const access = tags['access'];

      const icon = markerImageId({
        poi,
        poiOpacity: access === 'private' || access === 'no' ? 0.33 : 1,
        color,
        // Selection is the ring, so the marker keeps the color the objects
        // settings give every POI.
        halo: selected ? SELECTION_COLOR : undefined,
        markerType,
      });

      if (icon === undefined) {
        return [];
      }

      const name = getNameFromOsmElement(tags, language);

      const ele = tags['ele'] ? parseFloat(tags['ele']) : NaN;

      const labelMode = labelTooltipMode(
        labelVisibility,
        selected,
        labelsZoomedIn,
      );

      // Named first, kind of thing second — as the search list reads.
      const properties: PointProps = {
        id: stringifyFeatureId(id),
        icon,
        shape: shapeNameOf(markerType),
        ...(selected && { selected }),
        ...(labelMode && {
          labelMode,
          // Named first, then the more specific kind.
          labelPriority:
            (name ? 1000 : 0) + osmKindSpecificity(tags, osmMapping),
          labelName: name,
          labelText:
            (name && generic ? ' ' : '') +
            generic +
            (Number.isNaN(ele) ? '' : `\n${formatEle(ele)}`),
        }),
      };

      return [
        {
          type: 'Feature',
          id: properties.id,
          geometry: { type: 'Point', coordinates: [coords.lon, coords.lat] },
          properties,
        },
      ];
    }),
  };
}
