export type LineCap = 'butt' | 'round' | 'square';

/**
 * A dash array in pixels, as SVG takes it, as MapLibre's `line-dasharray`
 * drawing the same pattern:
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

/**
 * The pattern repeated, or failing that stretched, to a whole length, for a
 * data-driven `line-dasharray`: MapLibre stores that one's length as a Uint16,
 * so `[0, 1.6]` would be drawn squeezed into a length of 1.
 */
export function wholeDashArray(dashArray: readonly number[]): number[] {
  const length = dashArray.reduce((sum, d) => sum + d, 0);

  if (length <= 0) {
    return [...dashArray];
  }

  let times = 1;

  // MapLibre's atlas row is 256 texels whatever the length: past 8 line widths
  // the dash ends would blur, so a pattern stretches rather than repeats.
  while (
    length * (times + 1) <= 8 &&
    Math.abs(length * times - Math.round(length * times)) > 0.01
  ) {
    times++;
  }

  const whole = Math.max(1, Math.round(length * times));

  // A hair over the whole length, so the truncation can't drop a unit.
  const scale = (whole + 1e-6) / (length * times);

  return Array.from({ length: times }, () => dashArray)
    .flat()
    .map((d) => d * scale);
}
