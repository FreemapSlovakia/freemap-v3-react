import { sunOptionsSelector } from '@features/routePlanner/model/routeSun.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Feature, LineString } from 'geojson';
import { useMemo } from 'react';
import type { ColorizedPoint, Colorizer } from './colorize.js';
import { smoothsByZoom } from './index.js';

/**
 * Colorize `features` at the current integer `zoom`, memoizing the result per
 * zoom so panning and unrelated re-renders don't recompute and revisiting a
 * zoom is instant. The cache is keyed only by zoom and reset whenever the
 * `colorizer` or `features` reference changes — pass a stable (memoized)
 * `features` array so the cache survives across renders.
 */
export function useZoomColorize(
  colorizer: Colorizer | null,
  features: Feature<LineString>[],
  zoom: number,
): ColorizedPoint[][] {
  // Read here rather than threaded through every consumer: it belongs to the
  // reader, not to the features, and all three colorize hosts call this.
  const steepnessScale = useAppSelector(
    (state) => state.elevationSettings.steepnessScale,
  );

  const sunOptions = useAppSelector(sunOptionsSelector);

  // Reset the per-zoom cache whenever the inputs it colorizes change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: colorizer/features/scale are intentional cache-reset keys
  const cache = useMemo(
    () => new Map<number, ColorizedPoint[][]>(),
    [colorizer, features, steepnessScale, sunOptions],
  );

  // Round so a fractional zoom (mid-gesture, or a `zoomSnap` under 1) can't
  // spawn an unbounded set of near-duplicate cache entries that never hit;
  // smoothing at the nearest whole zoom is indistinguishable. One
  // entry answers every zoom for a mode that reads no smoothing window.
  const z = colorizer && smoothsByZoom(colorizer) ? Math.round(zoom) : 0;

  return useMemo(() => {
    if (!colorizer || features.length === 0) {
      return [];
    }

    const hit = cache.get(z);

    if (hit) {
      return hit;
    }

    const result = colorizer.compute(features, {
      zoom: z,
      steepnessScale,
      sunOptions,
    });

    cache.set(z, result);

    return result;
  }, [cache, colorizer, features, z, steepnessScale, sunOptions]);
}
