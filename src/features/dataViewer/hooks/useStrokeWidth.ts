import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { lineStyleFromProperties } from '@shared/styleFromProperties.js';
import type { Feature } from 'geojson';

/** How wide a loaded feature's line is drawn. */
export function useStrokeWidth(): (feature: Feature) => number {
  const defaultWidth = useAppSelector(
    (state) => state.trackViewerSettings.style.width,
  );

  return ({ properties }) =>
    lineStyleFromProperties(properties, false).width ?? defaultWidth;
}
