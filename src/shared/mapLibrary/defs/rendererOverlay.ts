import {
  type MapBody,
  OUTDOOR_ATTRIBUTION,
  rendererTileUrl,
} from '@shared/mapDefinitions.js';

/** One of the outdoor renderer's overlays. */
export function rendererOverlay(
  type: Parameters<typeof rendererTileUrl>[0],
  minZoom: number,
  zIndex: number,
): MapBody<'tile'> {
  return {
    url: rendererTileUrl(type),
    extraScales: [2, 3, 4],
    attribution: OUTDOOR_ATTRIBUTION,
    minZoom,
    maxNativeZoom: 20,
    premiumFromZoom: 19,
    zIndex,
  };
}
