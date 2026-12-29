import { tileZoomOffset } from '@shared/tileUrl.js';

/**
 * The part of a raster map's feature scale made by drawing the tiles of another
 * whole zoom: the nearest power of two. `zoomGridOffset` makes the rest.
 */
export const wholeFeatureScale = (featureScale: number): number =>
  2 ** Math.round(Math.log2(featureScale));

/**
 * The zoom a map draws from: a tile map's rises by the levels its tiles are
 * enlarged by, as they are of a lower level than the view.
 */
export function drawnMinZoom(
  def: {
    technology: string;
    minZoom?: number | undefined;
    scaleWithDpi?: boolean | undefined;
  },
  featureScale: number,
  /** The density raster tiles are fetched for; see `tileDensity`. */
  effectiveDpr: number,
): number | undefined {
  if (!def.minZoom || def.technology !== 'tile') {
    return def.minZoom;
  }

  const deeper = tileZoomOffset(
    Boolean(def.scaleWithDpi),
    effectiveDpr,
    wholeFeatureScale(featureScale),
  );

  return def.minZoom + Math.max(0, -deeper);
}

/** The feature scale raster maps get; pixel-exact allows no stretching. */
export const rasterFeatureScale = (
  featureScale: number,
  pixelExact: boolean,
): number => (pixelExact ? wholeFeatureScale(featureScale) : featureScale);

/**
 * The `@Nx` variant a tile layer fetches, or `undefined` to leave the pick to
 * the screen's density. `featureScale` is the layer's own: 1 for a layer that
 * scales with DPI on a dense screen.
 */
export function forcedTileScale({
  extraScales,
  fixedScale,
  featureScale,
  pixelExact,
  effectiveDpr,
}: {
  extraScales: number[] | undefined;
  /** A cached map holds exactly one variant. */
  fixedScale: number | undefined;
  featureScale: number;
  pixelExact: boolean;
  /** The density raster tiles are fetched for; see `tileDensity`. */
  effectiveDpr: number;
}): number | undefined {
  if (fixedScale !== undefined) {
    return fixedScale;
  }

  if (featureScale === 1 && !pixelExact) {
    return undefined;
  }

  const requested = effectiveDpr * featureScale;

  if (requested <= 1 || !extraScales?.length) {
    return 1;
  }

  const ceil = Math.ceil(requested);

  return extraScales.find((s) => s >= ceil) ?? Math.max(...extraScales);
}
