import { wholeFeatureScale } from './tileScale.js';

/**
 * The tile density pixel-exact drawing fetches: of the two whole densities
 * around the screen's, the one fewer zoom-levels away from it.
 */
export function pixelExactScale(dpr = window.devicePixelRatio || 1): number {
  const below = Math.floor(dpr);

  return below < 1 || dpr * dpr > below * (below + 1) ? below + 1 : below;
}

// Under half a level, or the next tile level would be drawn; null past it.
function exactOffset(dpr: number): number | null {
  const offset = Math.log2(pixelExactScale(dpr) / dpr);

  return Math.abs(offset) < 0.5 ? offset : null;
}

/** Whether pixel-exact has an effect, i.e. on a screen of fractional density. */
export const pixelExactApplies = (pixelExact: boolean, dpr: number): boolean =>
  pixelExact && Boolean(exactOffset(dpr));

/**
 * How far the zoom grid sits off whole levels. Pixel-exact shifts it so that a
 * tile level is shown at `pixelExactScale / dpr`, one tile pixel per device
 * pixel; else it stretches the tiles by what `wholeFeatureScale` leaves of the
 * feature scale, under half a level.
 */
export function zoomGridOffset(
  pixelExact: boolean,
  featureScale: number,
  dpr = window.devicePixelRatio || 1,
): number {
  return pixelExact
    ? (exactOffset(dpr) ?? 0)
    : Math.log2(featureScale / wholeFeatureScale(featureScale));
}

/**
 * The size raster maps are drawn at: pixel-exact also makes them larger or
 * smaller by how far the screen's density is from a whole one.
 */
export const drawnRasterScale = (
  pixelExact: boolean,
  featureScale: number,
  dpr: number,
): number =>
  wholeFeatureScale(featureScale) *
  2 ** zoomGridOffset(pixelExact, featureScale, dpr);

/** The density raster tiles are fetched for. */
export function tileDensity(pixelExact: boolean, dpr: number): number {
  return pixelExact && exactOffset(dpr) !== null ? pixelExactScale(dpr) : dpr;
}

/**
 * The zoom a map zoomed out all the way rests at: `lowest`, where the world
 * fills the screen, or the step the store rounds it up to.
 */
export function restingLowestZoom(
  lowest: number,
  snap: number,
  max = Number.POSITIVE_INFINITY,
): number {
  return Math.max(lowest, Math.min(snapZoom(lowest, snap), max));
}

/** `zoom` pulled onto the `snap` grid (0 = none). */
export function snapZoom(zoom: number, snap: number): number {
  return snap ? Math.round(zoom / snap) * snap : zoom;
}
