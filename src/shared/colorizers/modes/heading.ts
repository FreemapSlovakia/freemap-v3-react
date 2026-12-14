import { cumulativeDistances, smoothAngles } from '@shared/geoutils.js';
import { bearing } from '@turf/bearing';
import { getCoords } from '@turf/invariant';
import { type Colorizer, readNumericArray } from '../colorize.js';
import { featureSmoothingSpan } from '../smoothing.js';

/**
 * Colour by compass bearing, mapped cyclically onto a hue wheel so opposite
 * directions get opposite colours. North maps to red, East to yellow-green,
 * South to cyan, West to magenta. Prefers the device-recorded course when the
 * track carries one, otherwise derives heading from the segment geometry.
 */
export const headingColorizer: Colorizer = {
  // `paletteColorAt` lerps RGB linearly between stops, so a 7-stop wheel is enough
  // to approximate the HSV cycle; matching endpoints keeps it seamless.
  palette: [
    { r: 255, g: 0, b: 0, t: 0.0 },
    { r: 255, g: 255, b: 0, t: 1 / 6 },
    { r: 0, g: 255, b: 0, t: 2 / 6 },
    { r: 0, g: 255, b: 255, t: 3 / 6 },
    { r: 0, g: 0, b: 255, t: 4 / 6 },
    { r: 255, g: 0, b: 255, t: 5 / 6 },
    { r: 255, g: 0, b: 0, t: 1.0 },
  ],
  compute: (features, options) =>
    features.map((feature) => {
      const coords: [number, number][] = getCoords(feature);

      const recorded = readNumericArray(feature, 'courses', coords.length);

      let last = 0;

      // Heading at a point is the device-recorded course when present, else the
      // bearing of the segment leaving it. The last point, and any zero-length
      // segment (e.g. a coordinate duplicated where two route steps meet),
      // reuse the previous heading instead of snapping to north.
      const bearings = coords.map((coord, i) => {
        const rec = recorded?.[i];

        if (rec != null && Number.isFinite(rec)) {
          last = rec;
        } else {
          const next = coords[i + 1];

          if (next && (next[0] !== coord[0] || next[1] !== coord[1])) {
            last = bearing([coord[0], coord[1]], [next[0], next[1]]);
          }
        }

        return last;
      });

      // Bearings wrap, so smoothing must be circular (vector-averaged).
      const smoothed = smoothAngles(
        bearings,
        cumulativeDistances(coords),
        featureSmoothingSpan(0, coords, options),
      );

      return coords.map((coord, i) => {
        // smoothAngles (and turf bearing) yield −180..180; shift to the 0..1
        // hue wheel.
        const color = ((smoothed[i]! + 360) % 360) / 360;

        return { lat: coord[1], lon: coord[0], color };
      });
    }),
  scale: ({ cardinals }) => ({
    valueAt: (t) => `${Math.round(t * 360) % 360}°`,
    ticks: [
      { t: 0, label: cardinals.n },
      { t: 0.25, label: cardinals.e },
      { t: 0.5, label: cardinals.s },
      { t: 0.75, label: cardinals.w },
      { t: 1, label: cardinals.n },
    ],
  }),
};
