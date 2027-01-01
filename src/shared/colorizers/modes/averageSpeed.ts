import { scalarSpanColorizer } from './pathDetail.js';
import { SPEED_PALETTE } from './speed.js';

/**
 * The speed the profile expects on each stretch, from GraphHopper's
 * `average_speed` (km/h) — what a planned route has in place of a recording.
 */
export const averageSpeedColorizer = scalarSpanColorizer({
  detail: 'average_speed',
  palette: SPEED_PALETTE,
  unit: 'km/h',
  digits: 1,
});
