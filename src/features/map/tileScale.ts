/**
 * The feature scale raster maps get: the nearest power of two, as they are
 * enlarged by drawing the tiles of another whole zoom.
 */
export const rasterFeatureScale = (featureScale: number): number =>
  2 ** Math.round(Math.log2(featureScale));

/**
 * The `@Nx` variant a tile layer fetches, or `undefined` to leave the pick to
 * the screen's density. `featureScale` is the layer's own: 1 for a layer that
 * scales with DPI on a dense screen.
 */
export function forcedTileScale({
  extraScales,
  fixedScale,
  resolutionScale,
  featureScale,
  pixelExact,
  dpr,
  effectiveDpr,
}: {
  extraScales: number[] | undefined;
  /** A cached map holds exactly one variant. */
  fixedScale: number | undefined;
  resolutionScale: number | null;
  featureScale: number;
  pixelExact: boolean;
  dpr: number;
  /** The density raster tiles are fetched for; see `tileDensity`. */
  effectiveDpr: number;
}): number | undefined {
  if (fixedScale !== undefined) {
    return fixedScale;
  }

  if (resolutionScale === null && featureScale === 1 && !pixelExact) {
    return undefined;
  }

  const requested = pixelExact
    ? effectiveDpr * featureScale
    : (resolutionScale ?? dpr * featureScale);

  if (requested <= 1 || !extraScales?.length) {
    return 1;
  }

  const ceil = Math.ceil(requested);

  return extraScales.find((s) => s >= ceil) ?? Math.max(...extraScales);
}
