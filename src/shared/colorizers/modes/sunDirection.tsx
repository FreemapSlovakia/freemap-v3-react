import { mod } from '@shared/mathUtils.js';
import {
  FaArrowDown,
  FaArrowLeft,
  FaArrowRight,
  FaArrowsAltH,
  FaArrowUp,
} from 'react-icons/fa';
import { formatScaleNumber } from '../colorize.js';
import { sunColorizer } from './sun.js';

const SIDES = ['ahead', 'right', 'behind', 'left'] as const;

const AHEAD = { r: 255, g: 255, b: 255 };

const BEHIND = { r: 0, g: 0, b: 0 };

/**
 * Which side the sun shines from, clockwise from ahead: the lightness says
 * ahead or behind, the hue left or right.
 */
export const sunDirectionColorizer = sunColorizer({
  turning: true,
  ramp: [
    { ...AHEAD, t: 0 },
    { r: 0, g: 170, b: 50, t: 0.25 },
    { ...BEHIND, t: 0.5 },
    { r: 30, g: 90, b: 255, t: 0.75 },
    { ...AHEAD, t: 1 },
  ],
  sidelessRamp: [
    { ...AHEAD, t: 0 },
    { ...BEHIND, t: 1 },
  ],
  rampAt: ({ turn }, { sides }) => {
    const t = mod(turn, 360) / 360;

    return sides ? t : 2 * Math.min(t, 1 - t);
  },
  scale: ({ cm, language, sunOptions: { sides } }) => ({
    // The side, and how far off the way ahead.
    valueAt: (t) => {
      const side = sides
        ? SIDES[Math.round(t * 4) % 4]!
        : (['ahead', 'side', 'behind'] as const)[Math.round(t * 2)]!;

      const off = sides ? 360 * Math.min(t, 1 - t) : 180 * t;

      return `${cm.sun[side]}, ${formatScaleNumber(off, 0, language)}°`;
    },
    // Where the sun is, the traveller going up.
    ticks: sides
      ? [
          { t: 0.25, label: <FaArrowRight color="black" /> },
          { t: 0.5, label: <FaArrowDown color="white" /> },
          { t: 0.75, label: <FaArrowLeft color="white" /> },
          { t: 0.96, label: <FaArrowUp color="black" /> },
        ]
      : [
          { t: 0.04, label: <FaArrowUp color="black" /> },
          { t: 0.5, label: <FaArrowsAltH color="white" /> },
          { t: 0.96, label: <FaArrowDown color="white" /> },
        ],
  }),
});
