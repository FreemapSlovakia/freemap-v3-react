import { mapEngine } from '@features/map/mapEngine.js';
import { CursorCircle } from '@features/map/maplibre/overlays/CursorCircle.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { searchSetQuery } from '@features/search/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import type { LatLon } from '@shared/types/common.js';
import type { LeafletMouseEvent } from 'leaflet';
import { type ReactElement, useCallback, useState } from 'react';
import { Circle, useMapEvent } from 'react-leaflet';
import { useDispatch } from 'react-redux';

/** What the nearby search around a clicked place reaches, in metres. */
const NEARBY_RADIUS = 33;

export function MapDetailsTool(): ReactElement | null {
  const dispatch = useDispatch();

  useMapClick(({ at }) => {
    dispatch(
      searchSetQuery({ query: `@${at.lat.toFixed(6)},${at.lon.toFixed(6)}` }),
    );
  });

  const hasNearby = useAppSelector(
    (state) => !state.mapDetails.excludeSources.includes('overpass-nearby'),
  );

  return hasNearby ? (
    mapEngine === 'maplibre' ? (
      <CursorCircle id="fm-map-details" radius={NEARBY_RADIUS} />
    ) : (
      <LeafletCursorCircle />
    )
  ) : null;
}

function LeafletCursorCircle(): ReactElement | null {
  const [latLon, setLatLon] = useState<LatLon>();

  useMapEvent(
    'mousemove',
    useCallback(({ latlng, originalEvent }: LeafletMouseEvent) => {
      setLatLon(
        isEventOnMap(originalEvent)
          ? { lat: latlng.lat, lon: latlng.lng }
          : undefined,
      );
    }, []),
  );

  useMapEvent(
    'mouseout',
    useCallback(() => {
      setLatLon(undefined);
    }, []),
  );

  return latLon ? (
    <Circle
      interactive={false}
      center={[latLon.lat, latLon.lon]}
      radius={NEARBY_RADIUS}
      stroke={false}
    />
  ) : null;
}
