import { MapPickMarker } from '@features/mapPick/components/MapPickMarker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { CENTER_POI } from '../centerPoint.js';

/** Stages where the dial stands; `ToposcopeCenterPickingMenu` confirms it. */
export default function ToposcopeCenterPicking(): ReactElement {
  // As the drawn point confirming makes will look.
  const { color, markerType } = useAppSelector(
    (state) => state.drawingSettings.style,
  );

  return (
    <MapPickMarker poi={CENTER_POI} color={color} markerType={markerType} />
  );
}
