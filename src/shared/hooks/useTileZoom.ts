import { wholeFeatureScale } from '@features/map/tileScale.js';
import { tileDensity, zoomGridOffset } from '@features/map/zoomGrid.js';
import { tileZoomOffset } from '../tileUrl.js';
import { useAppSelector } from './useAppSelector.js';
import { useDevicePixelRatio } from './useDevicePixelRatio.js';

/**
 * The URL zoom a tile layer draws the current view at: the view's zoom capped
 * by the layer's native zoom, then offset for screen density or feature scale.
 */
export function useTileZoom(): (
  scaleWithDpi: boolean | undefined,
  maxNativeZoom?: number,
) => number {
  const screenDpr = useDevicePixelRatio();

  const pixelExact = useAppSelector((state) => state.map.pixelExact);

  const featureScale = useAppSelector((state) => state.map.featureScale);

  // The store's zoom rounded to a whole level, on the shifted grid if
  // pixel-exact; the feature size's shift doesn't change it (`drawnLayers`).
  const zoom = useAppSelector((state) =>
    Math.round(state.map.zoom + zoomGridOffset(pixelExact, 1, screenDpr)),
  );

  const dpr = tileDensity(pixelExact, screenDpr);

  return (scaleWithDpi, maxNativeZoom = Infinity) => {
    const offset = tileZoomOffset(
      Boolean(scaleWithDpi),
      dpr,
      wholeFeatureScale(featureScale),
    );

    // a dense screen's layer is given a native zoom one lower (`toNativeZoom`)
    const cap = offset === 1 ? maxNativeZoom - 1 : maxNativeZoom;

    return Math.max(0, Math.min(zoom, cap) + offset);
  };
}
