import { clamp } from '@shared/mathUtils.js';
import { formatScaleNumber } from '../colorize.js';
import { sunColorizer } from './sun.js';

/**
 * Where a height sits on the ramp, 0 to 1. By its square root, as a low sun
 * changes the most.
 */
const rampAt = (altitude: number, scale: number) =>
  Math.sqrt(clamp(altitude / scale, 0, 1));

/** Round heights under the scale's end, as many as its legend has room for. */
function tickHeights(scale: number): number[] {
  const ticks = [scale];

  for (const height of [60, 45, 30, 20, 10, 5, 2, 1]) {
    const t = rampAt(height, scale);

    if (t > 0.15 && rampAt(ticks.at(-1)!, scale) - t > 0.2) {
      ticks.push(height);
    }
  }

  return ticks;
}

/** How high the sun stands when the place is passed. */
export const sunHeightColorizer = sunColorizer({
  ramp: [
    { r: 190, g: 40, b: 40, t: 0 },
    { r: 240, g: 130, b: 20, t: 0.45 },
    { r: 255, g: 221, b: 0, t: 1 },
  ],
  rampAt: ({ altitude }, { heightScale }) => rampAt(altitude, heightScale),
  scale: ({ language, sunOptions: { heightScale } }) => ({
    valueAt: (t) => `${formatScaleNumber(t * t * heightScale, 0, language)}°`,
    ticks: tickHeights(heightScale).map((v) => ({
      t: rampAt(v, heightScale),
      label: `${v}°`,
    })),
  }),
});
