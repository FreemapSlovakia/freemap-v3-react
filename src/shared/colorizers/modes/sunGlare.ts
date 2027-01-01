import { clamp } from '@shared/mathUtils.js';
import { formatScaleNumber } from '../colorize.js';
import { type SeenSun, sunColorizer } from './sun.js';

const RAD = Math.PI / 180;

/** The angle between the level way ahead and the sun, 0 to 180°. */
export function glareAngle({ altitude, turn }: SeenSun): number {
  return (
    Math.acos(clamp(Math.cos(turn * RAD) * Math.cos(altitude * RAD), -1, 1)) /
    RAD
  );
}

/** How much the sun shines into the eyes, from whichever side. */
export const sunGlareColorizer = sunColorizer({
  turning: true,
  ramp: [
    { r: 200, g: 20, b: 50, t: 0 },
    { r: 245, g: 130, b: 20, t: 30 / 180 },
    { r: 250, g: 215, b: 50, t: 60 / 180 },
    { r: 120, g: 190, b: 80, t: 90 / 180 },
    { r: 0, g: 130, b: 150, t: 1 },
  ],
  rampAt: (sun) => glareAngle(sun) / 180,
  scale: ({ language }) => ({
    valueAt: (t) => `${formatScaleNumber(t * 180, 0, language)}°`,
    ticks: [30, 60, 90, 180].map((v) => ({ t: v / 180, label: `${v}°` })),
  }),
});
