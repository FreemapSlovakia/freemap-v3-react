import { CursorCircle } from '@features/map/maplibre/overlays/CursorCircle.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { searchSetQuery } from '@features/search/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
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
    <CursorCircle id="fm-map-details" radius={NEARBY_RADIUS} />
  ) : null;
}
