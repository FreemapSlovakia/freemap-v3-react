import z from 'zod';
import { ColorizingModeSchema } from './index.js';

// Shared bits for the per-feature colorize settings slices (routePlanner,
// tracking, trackViewer): the legend-toggle semantics (`toggleColorizeLegend`,
// used by all three) and the persisted `{ colorizeBy, colorizeLegend }` shape of
// the two whose mode is a preference. The data viewer's mode belongs to its
// data (`trackViewer.colorizeTrackBy`) and is saved with the map instead.

/**
 * Shared zod shape for a feature's persisted colorize preferences. Spread into
 * each feature's persisted-settings schema so the representation is defined
 * once (a feature may add its own fields beside it).
 */
export const ColorizeSettingsShape = {
  colorizeBy: ColorizingModeSchema.nullable(),
  colorizeLegend: z.boolean(),
};

/**
 * Applies a colorize-legend toggle in a settings reducer: sets the explicit
 * value, or flips the current one when the payload is omitted.
 */
export function toggleColorizeLegend(
  state: { colorizeLegend: boolean },
  payload: boolean | undefined,
): void {
  state.colorizeLegend = payload ?? !state.colorizeLegend;
}
