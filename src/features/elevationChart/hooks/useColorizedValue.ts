import { useColorizeScale } from '@shared/colorizers/colorizeScale.js';
import type { ColorizingMode } from '@shared/colorizers/index.js';
import { metersPerPixel } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMemo } from 'react';
import type { ElevationChartTarget } from '../model/target.js';
import { stopAtDistance, useChartColorize } from './useChartColorize.js';

export type ColorizedValue = { mode: ColorizingMode; value: string };

/**
 * What the colorize mode reads at a distance along the profile, as its legend
 * would read it — off the line smoothed about as the map draws it. It colorizes
 * the line itself, so it stays mounted to keep that between hovers.
 */
export function useColorizedValue(
  distance: number | undefined,
  /** How long the profile is. */
  profileMeters: number,
  target: ElevationChartTarget | null,
): ColorizedValue | undefined {
  // The power of two the chart rounds to anyway, so a pan doesn't re-render.
  const level = useAppSelector(({ map }) =>
    Math.round(Math.log2(metersPerPixel(map.zoom, map.lat))),
  );

  const { stops, mode, features } = useChartColorize(
    2 ** level,
    profileMeters,
    target,
  );

  // TODO where two parts of a track meet at one distance, the place should
  // settle which of them is read.
  const stop =
    distance === undefined ? undefined : stopAtDistance(stops, distance);

  const source = stop?.source === undefined ? undefined : features[stop.source];

  // Each line was scaled by its own range; a stable array keeps the scale memo.
  const sourceFeatures = useMemo(
    () => (source ? [source] : undefined),
    [source],
  );

  // Read at the stops' smoothing, so the values are what they were scaled by.
  const { valueAt } = useColorizeScale(mode, sourceFeatures, 2 ** level);

  const value = stop && valueAt?.(stop.color);

  return mode && value !== undefined ? { mode, value } : undefined;
}
