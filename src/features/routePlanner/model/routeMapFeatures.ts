import type { Feature, LineString } from 'geojson';
import type { Alternative, StepMode } from './actions.js';
import {
  INACTIVE_ALTERNATIVE_COLOR,
  STEP_MODE_COLORS,
  stepModeDashArray,
} from './routeColors.js';

export type RouteLineProps = {
  /** `<alternative>/<leg>`: what a click selects. */
  id: string;
  shape: 'none';
  alt: number;
  leg: number;
  active: boolean;
  /** Of the selected stretch, wearing the selection casing. */
  selected: boolean;
  /** Joins two legs; neither clicked nor selected. */
  connector: boolean;
  /** Where routing gave up; kept over a colorized line. */
  error: boolean;
  color: string;
  /** Dotted, as the mode is drawn (`stepModeDashArray`). */
  dotted: boolean;
  /** The active alternative over the others. */
  order: number;
};

/**
 * Every alternative's steps as lines, the active one's in their mode's color
 * and dash, the others grey; `selectedStretch` is the first and last leg of a
 * selected stretch of the active one.
 */
export function routeLines(
  alternatives: readonly Alternative[],
  activeIndex: number,
  selectedStretch: readonly [number, number] | undefined,
): Feature<LineString, RouteLineProps>[] {
  // The active one last, so a click on a road shared with another takes it.
  const order = alternatives
    .map((alternative, alt) => ({ alternative, alt }))
    .toSorted(
      (a, b) => Number(a.alt === activeIndex) - Number(b.alt === activeIndex),
    );

  return order.flatMap(({ alternative, alt }) => {
    const active = alt === activeIndex;

    return alternative.legs.flatMap((leg, legIndex) =>
      leg.steps.flatMap((step) => {
        if (step.geometry.coordinates.length < 2) {
          return [];
        }

        const mode: StepMode = step.mode;

        const connector = Boolean(step.connector);

        return [
          {
            type: 'Feature' as const,
            geometry: {
              type: 'LineString' as const,
              coordinates: step.geometry.coordinates.map(([lon, lat]) => [
                lon,
                lat,
              ]),
            },
            properties: {
              id: `${alt}/${legIndex}`,
              shape: 'none' as const,
              alt,
              leg: legIndex,
              active,
              selected:
                active &&
                !connector &&
                selectedStretch !== undefined &&
                legIndex >= selectedStretch[0] &&
                legIndex <= selectedStretch[1],
              connector,
              error: mode === 'error',
              color: active
                ? STEP_MODE_COLORS[mode]
                : INACTIVE_ALTERNATIVE_COLOR,
              dotted: stepModeDashArray(mode) !== undefined,
              order: active ? 1 : 0,
            },
          },
        ];
      }),
    );
  });
}
