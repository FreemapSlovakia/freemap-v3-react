import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import { useMapClick } from '@features/map/useMapClick.js';
import type { MarkerType } from '@features/objects/model/actions.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';

/** How the pending answer looks. */
export type PickMarkerLook = {
  color?: string;
  markerType?: MarkerType;
} & (
  | { faIcon: ReactElement; poi?: never }
  /** As the answer will look once confirmed, a drawn point's POI symbol. */
  | { poi: string; faIcon?: never }
);

type Props = {
  position: LatLon | null;
  /** Stages a place; dispatched on a map click and at the end of a drag. */
  pickAction: (position: LatLon) => UnknownAction;
  /** Where the marker is mid-drag, for what must follow it; null on drop. */
  onDrag?: (position: LatLon | null) => void;
} & PickMarkerLook;

/**
 * A picking mode's pending answer: a map click puts the marker there, dragging
 * moves it, and the mode's `PickingMenu` confirms it. Mount it only while the
 * mode picks — it takes the map's clicks.
 */
export function PickMarker({
  position,
  pickAction,
  faIcon,
  poi,
  color,
  markerType,
  onDrag,
}: Props): ReactElement | null {
  const glyph = poi === undefined ? { faIcon } : { poi };

  const dispatch = useDispatch();

  useMapClick(({ at }) => {
    dispatch(pickAction(at));
  });

  if (!position) {
    return null;
  }

  return (
    <MapPin
      lat={position.lat}
      lon={position.lon}
      zIndex={1}
      owned
      icon={{ color, markerType, ...glyph }}
      onDrag={onDrag}
      onDragEnd={(at) => {
        onDrag?.(null);

        dispatch(pickAction(at));
      }}
    />
  );
}
