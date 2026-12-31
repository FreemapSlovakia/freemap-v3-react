import type { MapFeature } from '@features/map/mapController.js';
import { useHoldMenuPlace } from '@features/map/menuPlace.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, Position } from 'geojson';
import { useDrawnPart } from './hooks/useDrawnPart.js';
import { placeForPointOf } from './model/dataViewerFeatures.js';
import { editableParts } from './vertexEditing.js';
import { vertexOfHandle } from './vertexHandle.js';

/** Where the context menu puts the next point of what is being drawn. */
export function drawPositionOf(
  drawn: { index: number; ring: boolean },
  features: Feature[],
  feature: MapFeature | undefined,
  at: LatLon,
): Position {
  const vertex = vertexOfHandle(feature);

  const geometry = vertex && features[vertex.index]?.geometry;

  // A line may meet itself, but a polygon's outline must not.
  const place = drawn.ring ? placeForPointOf(drawn.index, feature, at) : at;

  return (
    (
      geometry && editableParts(geometry)?.[vertex.part]?.[vertex.vertex]
    )?.slice(0, 2) ?? [place.lon, place.lat]
  );
}

type Props = {
  /** As `DrawMenuItems` has them. */
  at: LatLon;
  feature: MapFeature | undefined;
};

/** Holds the drawn part's next segment at the open menu's place. */
export function DrawMenuPlace({ at, feature }: Props): null {
  const drawn = useDrawnPart();

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const position =
    drawn && features && drawPositionOf(drawn, features, feature, at);

  useHoldMenuPlace(
    position && drawn.extends(position)
      ? { lat: position[1]!, lon: position[0]! }
      : null,
  );

  return null;
}
