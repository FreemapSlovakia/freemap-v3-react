import type { BeamOptions } from '@shared/beamIcon.js';

/** What the located position is drawn in. */
export const LOCATION_COLOR = '#3388ff';

/** Leaflet's own circle default, restated because the fix's age fades it. */
export const CIRCLE_FILL_OPACITY = 0.2;

const BEAM_SIZE = 120;

const MIN_SPREAD = 12;

const MAX_SPREAD = 60;

/**
 * The heading's uncertainty as the beam draws it. Its width doubles as the
 * readout — narrow for a well-calibrated compass, wide when falling back to
 * the GPS course — and two accuracies that clamp alike draw the same wedge.
 */
export const clampSpread = (spread: number) =>
  Math.min(Math.max(spread, MIN_SPREAD), MAX_SPREAD);

/** The heading wedge, pointing north. */
export const headingBeamOptions = (spread: number): BeamOptions => ({
  halfAngle: spread,
  size: BEAM_SIZE,
  radius: 52,
  color: LOCATION_COLOR,
  innerStop: 0.2,
  innerOpacity: 0.75,
  gradientId: 'fm-heading-beam',
});
