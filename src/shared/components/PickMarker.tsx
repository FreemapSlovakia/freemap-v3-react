import { mapEngine } from '@features/map/mapEngine.js';
import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import { useMapClick } from '@features/map/useMapClick.js';
import type { MarkerType } from '@features/objects/model/actions.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import { RichMarker } from '@shared/components/RichMarker.js';
import type { LatLon } from '@shared/types/common.js';
import type {
  DragEndEvent,
  LeafletEvent,
  Marker as LeafletMarker,
} from 'leaflet';
import { type ReactElement, useCallback } from 'react';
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

  const handleDragEnd = useCallback(
    (e: DragEndEvent) => {
      const { lat, lng } = e.target.getLatLng();

      onDrag?.(null);

      dispatch(pickAction({ lat, lon: lng }));
    },
    [dispatch, pickAction, onDrag],
  );

  const handleDrag = useCallback(
    (e: LeafletEvent) => {
      const { lat, lng } = (e.target as LeafletMarker).getLatLng();

      onDrag?.({ lat, lon: lng });
    },
    [onDrag],
  );

  if (position && mapEngine === 'maplibre') {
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

  return (
    position && (
      <RichMarker
        draggable
        pane="fm-active-overlay"
        position={{ lat: position.lat, lng: position.lon }}
        color={color}
        markerType={markerType}
        {...glyph}
        eventHandlers={
          onDrag
            ? { drag: handleDrag, dragend: handleDragEnd }
            : { dragend: handleDragEnd }
        }
      />
    )
  );
}
