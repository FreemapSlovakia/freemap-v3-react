import type { MapFeature } from '@features/map/mapController.js';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, Position } from 'geojson';
import { useEffect, useSyncExternalStore } from 'react';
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

// Null where the menu is open but puts no point.
let current: Position | null | undefined;

const listeners = new Set<() => void>();

function setPlace(place: Position | null | undefined) {
  current = place;

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => current;

/** Where the open context menu puts the next point, or null; unset if closed. */
export const useDrawMenuPlace = (): Position | null | undefined =>
  useSyncExternalStore(subscribe, getSnapshot);

type Props = {
  /** As `DrawMenuItems` has them. */
  at: LatLon;
  feature: MapFeature | undefined;
  features: Feature[];
};

/** Holds the drawn part's next segment at the open menu's place. */
export function DrawMenuPlace({ at, feature, features }: Props): null {
  const drawn = useDrawnPart();

  const position = drawn && drawPositionOf(drawn, features, feature, at);

  const [lon, lat] = position && drawn.extends(position) ? position : [];

  useEffect(() => {
    setPlace(lon === undefined || lat === undefined ? null : [lon, lat]);

    return () => setPlace(undefined);
  }, [lon, lat]);

  return null;
}
