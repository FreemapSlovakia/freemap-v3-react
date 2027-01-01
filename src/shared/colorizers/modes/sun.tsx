import { bearingTo, cumulativeDistances } from '@shared/geoutils.js';
import { angleDiff, clamp, mod } from '@shared/mathUtils.js';
import type { Feature, LineString } from 'geojson';
import { FaMoon } from 'react-icons/fa';
import { GiPeaks } from 'react-icons/gi';
import z from 'zod';
import {
  type ColorizeOptions,
  type Colorizer,
  type ColorizeScale,
  type ColorPalette,
  formatScaleNumber,
  readPathDetails,
  type ScaleContext,
  SUN_DEFAULT_OPTIONS,
  type SunOptions,
} from '../colorize.js';
import { featureSmoothingSpan } from '../smoothing.js';
import { pointAlong, scalarSpanColorizer } from './pathDetail.js';

/** The detail every sun mode reads. The route planner computes it. */
export const SUN_DETAIL = 'sun';

const SunSchema = z.object({
  /** `shade` is where the terrain hides the sun that is up. */
  sky: z.enum(['sun', 'shade', 'night']),
  /** Degrees over a flat horizon. */
  altitude: z.number(),
  /** Degrees from north. */
  azimuth: z.number(),
});

type Sun = z.infer<typeof SunSchema>;

/** The sun as the traveller has it. */
export type SeenSun = {
  altitude: number;
  /** Its bearing from the way ahead, clockwise in degrees. */
  turn: number;
};

/** The sun as a path detail's value, which is a string. */
export function sunValue({ sky, altitude, azimuth }: Sun): string {
  return `${sky} ${altitude.toFixed(2)} ${azimuth.toFixed(1)}`;
}

export function parseSun(value: string): Sun | undefined {
  const [sky, altitude, azimuth] = value.split(' ');

  return SunSchema.safeParse({
    sky,
    altitude: Number(altitude),
    azimuth: Number(azimuth),
  }).data;
}

/** Where the bands of night and shade end on the palette; the sun's ramp follows. */
const NIGHT_END = 0.16;

export const SHADE_END = 0.23;

/** The night band runs from this height of the sun to 0°, in degrees. */
const NIGHT_BOTTOM = -16;

/** Under this the twilight is over and the night as dark as it gets. */
const TWILIGHT_BOTTOM = -12;

// A hue no mode's ramp has, gray and blue among them. All are darker than the
// shade, which is in daylight.
const NIGHT_STOPS = [
  { r: 40, g: 12, b: 70, altitude: NIGHT_BOTTOM },
  { r: 40, g: 12, b: 70, altitude: TWILIGHT_BOTTOM },
  { r: 85, g: 32, b: 128, altitude: -6 },
  { r: 126, g: 72, b: 166, altitude: 0 },
];

const SHADE_COLOR = { r: 165, g: 120, b: 195 };

/** Where on the palette a sun under the horizon lies. */
const nightAt = (altitude: number) =>
  clamp(1 - altitude / NIGHT_BOTTOM, 0, 1 - 1e-6) * NIGHT_END;

// Never on the very edge, where the palette still gives the shade's color.
const onRamp = (f: number) => SHADE_END + Math.max(f, 1e-6) * (1 - SHADE_END);

/** How far either way the heading is taken, at least. */
const HEADING_REACH_METERS = 10;

/** The reach widens on a line longer than this many of them. */
const MAX_REACHES = 10_000;

/** Slack before the stretches of two samples count as apart. */
const MEETING_SLACK_METERS = 0.5;

/** The sun `f` of the way from `a` to `b`; its turn may leave 0 to 360. */
const between = (a: SeenSun, b: SeenSun, f: number): SeenSun => ({
  altitude: a.altitude + (b.altitude - a.altitude) * f,
  turn: a.turn + angleDiff(b.turn, a.turn) * f,
});

/**
 * A stretch over which the sun goes from `a` to `b`, as spans with a place on
 * the palette at either end. Cut where the sun passes dead ahead or behind: a
 * ramp may jump from its one end to the other there, or turn back.
 */
function blend(
  start: number,
  end: number,
  a: SeenSun,
  b: SeenSun,
  place: (sun: SeenSun) => number,
) {
  const turned = angleDiff(b.turn, a.turn);

  const crossing =
    180 *
    (turned > 0 ? Math.floor(a.turn / 180) + 1 : Math.ceil(a.turn / 180) - 1);

  const cut = turned === 0 ? 1 : (crossing - a.turn) / turned;

  const pieces = cut < 1 ? [0, cut, 1] : [0, 1];

  return pieces.slice(1).map((to, i) => {
    const from = pieces[i]!;

    // Read just inside the piece, on its own side of the cut.
    const inset = (to - from) * 1e-4;

    return {
      start: start + (end - start) * from,
      end: start + (end - start) * to,
      value: place(between(a, b, from + inset)),
      endValue: place(between(a, b, to - inset)),
    };
  });
}

type SunSpec = {
  /** The colors of a sun that is out, over the ramp's own 0 to 1. */
  ramp: ColorPalette;
  /** The ramp while the sides are not told apart. */
  sidelessRamp?: ColorPalette;
  /** Where on the ramp, 0 to 1, the sun lies. */
  rampAt: (sun: SeenSun, options: SunOptions) => number;
  /** The ramp's legend, its positions 0 to 1; at 0 a tick hits the shade's. */
  scale: (
    context: ScaleContext,
  ) => Required<Pick<ColorizeScale, 'ticks' | 'valueAt'>>;
  /** Reads `turn`; the heading is smoothed by zoom so that bends don't flicker. */
  turning?: true;
};

// The doubled stops make the steps between night, shade and sun hard.
const withBands = (ramp: ColorPalette): ColorPalette => [
  ...NIGHT_STOPS.map(({ altitude, ...color }) => ({
    ...color,
    t: (1 - altitude / NIGHT_BOTTOM) * NIGHT_END,
  })),
  { ...SHADE_COLOR, t: NIGHT_END },
  { ...SHADE_COLOR, t: SHADE_END },
  ...ramp.map((stop) => ({ ...stop, t: onRamp(stop.t) })),
];

/**
 * Which way the line goes at a distance along it, degrees from north, and the
 * distances where that changes. The heading is that of the chord over `reach`
 * either way: smoothed, yet true all along a straight.
 */
function headings(coordinates: number[][], options?: ColorizeOptions) {
  const cum = cumulativeDistances(coordinates);

  const reach = Math.max(
    HEADING_REACH_METERS,
    (cum.at(-1) ?? 0) / MAX_REACHES,
    featureSmoothingSpan(0, coordinates, options) / 2,
  );

  const at = (meters: number) => pointAlong(coordinates, cum, meters);

  const bends: number[] = [];

  for (const meters of cum
    .flatMap((vertex) => [vertex - reach, vertex, vertex + reach])
    .sort((a, b) => a - b)) {
    if (meters - (bends.at(-1) ?? -Infinity) >= reach * 0.9) {
      bends.push(meters);
    }
  }

  return {
    bends,
    headingAt: (meters: number) => {
      const from = at(meters - reach);

      const to = at(meters + reach);

      // Where the way turns back on itself the chord has no length.
      return from.lat === to.lat && from.lon === to.lon
        ? bearingTo(at(meters), to)
        : bearingTo(from, to);
    },
  };
}

function nightLabel(altitude: number, { cm, language }: ScaleContext): string {
  return altitude < TWILIGHT_BOTTOM
    ? cm.sun.night
    : `${cm.sun.twilight}, ${formatScaleNumber(Math.round(altitude) || 0, 0, language)}°`;
}

/** A mode showing the sun: a ramp of its own after the bands without sun. */
export function sunColorizer(spec: SunSpec): Colorizer {
  const spansOf = (feature: Feature<LineString>, options?: ColorizeOptions) => {
    const spans = (readPathDetails(feature, SUN_DETAIL) ?? [])
      .flatMap(({ start, end, value }) => {
        const sun = parseSun(value);

        return sun ? [{ start, end, sun }] : [];
      })
      .sort((a, b) => a.start - b.start);

    const way = spec.turning
      ? headings(feature.geometry.coordinates, options)
      : undefined;

    const middle = (i: number) => (spans[i]!.start + spans[i]!.end) / 2;

    /** The sun within a span, on its way to the neighbour's under the same sky. */
    const seenAt = (i: number, meters: number): SeenSun => {
      const { start, end, sun } = spans[i]!;

      const before = meters < middle(i);

      const j = before ? i - 1 : i + 1;

      const next = spans[j];

      const meets =
        next?.sun.sky === sun.sky &&
        (before ? start - next.end : next.start - end) < MEETING_SLACK_METERS;

      // Its azimuth, until the heading is taken off.
      const from = { altitude: sun.altitude, turn: sun.azimuth };

      const { altitude, turn } = meets
        ? between(
            from,
            { altitude: next.sun.altitude, turn: next.sun.azimuth },
            (meters - middle(i)) / (middle(j) - middle(i)),
          )
        : from;

      return {
        altitude,
        turn: way ? mod(turn - way.headingAt(meters), 360) : 0,
      };
    };

    const place = (sun: SeenSun) =>
      onRamp(spec.rampAt(sun, options?.sunOptions ?? SUN_DEFAULT_OPTIONS));

    let bend = 0;

    return spans.flatMap(({ start, end, sun: { sky } }, i) => {
      if (sky === 'shade') {
        return [{ start, end, value: (NIGHT_END + SHADE_END) / 2 }];
      }

      if (sky === 'night') {
        const knots = [start, middle(i), end].map((meters) => ({
          meters,
          value: nightAt(seenAt(i, meters).altitude),
        }));

        return knots.slice(1).map((to, k) => ({
          start: knots[k]!.meters,
          end: to.meters,
          value: knots[k]!.value,
          endValue: to.value,
        }));
      }

      const knots = [start, middle(i)];

      for (; way && way.bends[bend]! < end; bend++) {
        if (way.bends[bend]! > start) {
          knots.push(way.bends[bend]!);
        }
      }

      const seen = [...knots, end]
        .sort((a, b) => a - b)
        .map((meters) => ({ meters, sun: seenAt(i, meters) }));

      return seen
        .slice(1)
        .flatMap((to, k) =>
          blend(seen[k]!.meters, to.meters, seen[k]!.sun, to.sun, place),
        );
    });
  };

  return {
    ...scalarSpanColorizer({
      detail: SUN_DETAIL,
      palette: withBands(spec.ramp),
      spansOf,
      scale: (context) => {
        const { ticks, valueAt } = spec.scale(context);

        return {
          wide: true,
          valueAt: (t) =>
            t < NIGHT_END
              ? nightLabel((1 - t / NIGHT_END) * NIGHT_BOTTOM, context)
              : t < SHADE_END
                ? context.cm.sun.shade
                : valueAt((t - SHADE_END) / (1 - SHADE_END)),
          ticks: [
            { t: NIGHT_END / 4, label: <FaMoon color="white" /> },
            {
              t: (NIGHT_END + SHADE_END) / 2,
              label: <GiPeaks color="white" />,
            },
            ...ticks.map((tick) => ({ ...tick, t: onRamp(tick.t) })),
          ],
        };
      },
    }),
    isAvailable: (features) =>
      features.some((feature) => readPathDetails(feature, SUN_DETAIL)?.length),
    needsSun: true,
    blends: true,
    sidelessPalette: spec.sidelessRamp && withBands(spec.sidelessRamp),
    ...(spec.turning && { smoothsByZoom: true }),
  };
}
