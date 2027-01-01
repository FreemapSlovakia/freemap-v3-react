import z from 'zod';
import type { Colorizer } from './colorize.js';
import { averageSpeedColorizer } from './modes/averageSpeed.js';
import { batteryColorizer } from './modes/battery.js';
import { cadenceColorizer } from './modes/cadence.js';
import { curvatureColorizer } from './modes/curvature.js';
import { elevationColorizer } from './modes/elevation.js';
import { gsmSignalColorizer } from './modes/gsmSignal.js';
import { headingColorizer } from './modes/heading.js';
import { heartRateColorizer } from './modes/heartRate.js';
import { hikeRatingColorizer } from './modes/hikeRating.js';
import { maxSpeedColorizer } from './modes/maxSpeed.js';
import { mtbRatingColorizer } from './modes/mtbRating.js';
import { powerColorizer } from './modes/power.js';
import { roadTypeColorizer } from './modes/roadType.js';
import { smoothnessColorizer } from './modes/smoothness.js';
import { speedColorizer } from './modes/speed.js';
import { steepnessColorizer } from './modes/steepness.js';
import { sunDirectionColorizer } from './modes/sunDirection.js';
import { sunGlareColorizer } from './modes/sunGlare.js';
import { sunHeightColorizer } from './modes/sunHeight.js';
import { surfaceColorizer } from './modes/surface.js';
import { temperatureColorizer } from './modes/temperature.js';
import { timeColorizer } from './modes/time.js';
import { trackTypeColorizer } from './modes/trackType.js';
import { trailColorColorizer } from './modes/trailColors.js';

export const colorizers = {
  elevation: elevationColorizer,
  steepness: steepnessColorizer,
  surface: surfaceColorizer,
  smoothness: smoothnessColorizer,
  roadType: roadTypeColorizer,
  trackType: trackTypeColorizer,
  hikeRating: hikeRatingColorizer,
  mtbRating: mtbRatingColorizer,
  trailColor: trailColorColorizer,
  curvature: curvatureColorizer,
  maxSpeed: maxSpeedColorizer,
  speed: speedColorizer,
  averageSpeed: averageSpeedColorizer,
  heartRate: heartRateColorizer,
  cadence: cadenceColorizer,
  power: powerColorizer,
  temperature: temperatureColorizer,
  time: timeColorizer,
  heading: headingColorizer,
  sunHeight: sunHeightColorizer,
  sunDirection: sunDirectionColorizer,
  sunGlare: sunGlareColorizer,
  battery: batteryColorizer,
  gsmSignal: gsmSignalColorizer,
} as const satisfies Record<string, Colorizer>;

// Menu order, in groups the dropdown sets off with dividers: the terrain, how
// the user moved, the sun, what the way is, what a sensor recorded, what the device did.
export const colorizingModeGroups = [
  ['elevation', 'steepness'],
  ['time', 'speed', 'averageSpeed', 'heading'],
  ['sunHeight', 'sunDirection', 'sunGlare'],
  [
    'surface',
    'smoothness',
    'roadType',
    'trackType',
    'curvature',
    'maxSpeed',
    'hikeRating',
    'mtbRating',
    'trailColor',
  ],
  ['heartRate', 'cadence', 'power', 'temperature'],
  ['battery', 'gsmSignal'],
] as const satisfies ReadonlyArray<ReadonlyArray<keyof typeof colorizers>>;

/** Menu order, and the source of truth for valid modes. */
export const colorizingModes = colorizingModeGroups.flat();

export type ColorizingMode = (typeof colorizingModes)[number];

/** Index of the menu group a mode is in, so the menu can divide between them. */
export function colorizingModeGroup(mode: ColorizingMode): number {
  return colorizingModeGroups.findIndex((group) =>
    (group as readonly string[]).includes(mode),
  );
}

export const ColorizingModeSchema = z.enum(colorizingModes);

/**
 * The path details a mode can be answered with, as GraphHopper names them. A
 * menu matches these against what the active profile asks for, so a mode the
 * router will never report for it is left out rather than shown dead.
 */
export function colorizerDetails(mode: ColorizingMode): string[] {
  const { detail, needsSun }: Colorizer = colorizers[mode];

  // The sun's are computed, not the router's.
  return detail === undefined || needsSun
    ? []
    : typeof detail === 'string'
      ? [detail]
      : detail;
}

/** Whether a colorize mode is derived from the elevation coordinate. */
export function colorizerNeedsElevation(mode: ColorizingMode): boolean {
  return Boolean(colorizers[mode].needsElevation);
}

/** Whether a mode's colors change with the scale the line is seen at. */
export function smoothsByZoom(colorizer: Colorizer): boolean {
  return !colorizer.spanBased || Boolean(colorizer.smoothsByZoom);
}

/** Whether a colorize mode shows the sun along a planned route. */
export function colorizerNeedsSun(mode: ColorizingMode): boolean {
  const colorizer: Colorizer = colorizers[mode];

  return Boolean(colorizer.needsSun);
}

export type { ColorizedPoint, Colorizer, ColorPalette } from './colorize.js';
