/** How many steps the map layers go darker, and how many lighter. */
export const BRIGHTNESS_STEPS = 8;

/** At the darkest step, white is dimmed to `1 - MAX_DARKEN`. */
const MAX_DARKEN = 0.8;

/** At the lightest step, black is raised to `MAX_LIGHTEN`; white stays. */
const MAX_LIGHTEN = 0.8;

/**
 * Where black and white land at a brightness step, each channel mapped
 * linearly between them. Each step scales by the same ratio rather than the
 * same amount, as the eye sees ratios.
 */
export function brightnessRange(step: number): [min: number, max: number] {
  const t = Math.abs(step) / BRIGHTNESS_STEPS;

  if (step < 0) {
    return [0, (1 - MAX_DARKEN) ** t];
  }

  // Mixed with white; what is left of black's darkness shrinks by equal ratios.
  return [step > 0 ? 1 - (1 - MAX_LIGHTEN) ** t : 0, 1];
}

/** The CSS filter of the map layers at a brightness step. */
export function brightnessFilter(step: number): string {
  const [min, max] = brightnessRange(step);

  if (max < 1) {
    return `brightness(${max})`;
  }

  // x → min + (1 − min)·x
  return min > 0
    ? `contrast(${(1 - min) / (1 + min)}) brightness(${1 + min})`
    : '';
}
