export type LineCap = 'butt' | 'round' | 'square';

/**
 * A dash array in pixels, as Leaflet's SVG takes it, as MapLibre's
 * `line-dasharray` drawing the same pattern:
 * - in line widths;
 * - an odd-length list repeated to an even one, as SVG does (MapLibre joins its
 *   ends into one dash instead, so `[9]` would be a solid line);
 * - a square cap lengthening each dash into its gap by a width, as SVG's does
 *   and MapLibre's doesn't. A round cap does it in both.
 */
export function lineDashArray(
  dashArray: readonly number[],
  width: number,
  lineCap: LineCap,
): number[] | undefined {
  if (!dashArray.length) {
    return undefined;
  }

  const even =
    dashArray.length % 2 ? [...dashArray, ...dashArray] : [...dashArray];

  const cap = lineCap === 'square' ? 1 : 0;

  return even.map((d, i) =>
    i % 2 ? Math.max(0, d / width - cap) : d / width + cap,
  );
}
