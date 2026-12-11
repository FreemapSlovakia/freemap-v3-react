import { useBsTheme } from '@shared/hooks/useBsTheme.js';
import { useMemo } from 'react';

/**
 * A Bootstrap color variable as MapLibre takes it, read per theme: Leaflet's
 * SVG resolves `var(--bs-…)` in the page, MapLibre's paint doesn't.
 */
export function useCssColor(variable: string, fallback: string): string {
  const theme = useBsTheme();

  // biome-ignore lint/correctness/useExhaustiveDependencies: the value is read from the page per theme
  return useMemo(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(variable)
        .trim() || fallback,
    [variable, fallback, theme],
  );
}
