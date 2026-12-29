import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import { zoomGridOffset } from './zoomGrid.js';

/** `zoomGridOffset` for the map as it is set and the screen it is on. */
export function useZoomGridOffset(): number {
  return zoomGridOffset(
    useAppSelector((state) => state.map.pixelExact),
    useAppSelector((state) => state.map.featureScale),
    useDevicePixelRatio(),
  );
}
