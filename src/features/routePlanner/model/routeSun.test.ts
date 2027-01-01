import type { RootState } from '@app/store/store.js';
import {
  parseSun,
  SHADE_END,
  SUN_DETAIL,
} from '@shared/colorizers/modes/sun.js';
import { sunDirectionColorizer } from '@shared/colorizers/modes/sunDirection.js';
import {
  glareAngle,
  sunGlareColorizer,
} from '@shared/colorizers/modes/sunGlare.js';
import { sunHeightColorizer } from '@shared/colorizers/modes/sunHeight.js';
import { describe, expect, it } from 'vitest';
import { routeColorizeFeatures } from './pathDetails.js';
import { routePlannerInitialState } from './reducer.js';
import { alternative, step } from './routeFixtures.js';
import {
  maxAltitude,
  routeSunKey,
  sunDetails,
  sunSamples,
} from './routeSun.js';
import { routePlannerSettingsInitialState } from './settingsReducer.js';

// About 1.5 km due east at 48°.
const east = alternative([
  [17, 48],
  [17.02, 48],
]);

describe('sunSamples', () => {
  it('covers the route end to end, timed from the departure', () => {
    const samples = sunSamples(east, [], 1_000_000);

    expect(samples).toHaveLength(30);

    expect(samples[0]!.start).toBe(0);

    for (const [i, sample] of samples.slice(1).entries()) {
      expect(sample.start).toBeCloseTo(samples[i]!.end);
    }

    // The step takes a minute; the samples are its stretches' middles.
    expect(samples[0]!.time).toBeCloseTo(1_001_000, 0);

    expect(samples.at(-1)!.time).toBeCloseTo(1_059_000, 0);
  });

  it('keeps under the cap on a long route', () => {
    const long = alternative([
      [17, 48],
      [22, 48],
    ]);

    expect(sunSamples(long, [], 0)).toHaveLength(1500);
  });

  it('passes what follows a stop later', () => {
    const leg = (from: number) => ({
      distance: 100,
      duration: 60,
      steps: [
        step([
          [from, 48],
          [from + 0.01, 48],
        ]),
      ],
    });

    const samples = sunSamples(
      { distance: 200, duration: 120, legs: [leg(17), leg(17.01)] },
      [{ kind: 'pause', minutes: 10 }],
      0,
    );

    expect(samples[0]!.time).toBeLessThan(60_000);

    expect(samples.at(-1)!.time).toBeGreaterThan(660_000);
  });

  it('has none for a route of no length', () => {
    expect(
      sunSamples(
        alternative([
          [17, 48],
          [17, 48],
        ]),
        [],
        0,
      ),
    ).toEqual([]);
  });
});

describe('routeSunKey', () => {
  const key = (departure: number | null, colorizeBy = 'sunHeight') =>
    routeSunKey({
      auth: { user: { premiumExpiration: new Date(Date.now() + 1e9) } },
      routePlanner: {
        ...routePlannerInitialState,
        alternatives: [east],
        departure,
      },
      routePlannerSettings: { ...routePlannerSettingsInitialState, colorizeBy },
    } as unknown as RootState);

  it('needs a sun mode and a departure', () => {
    expect(key(1)).toBeDefined();

    expect(key(null)).toBeUndefined();

    expect(key(1, 'surface')).toBeUndefined();
  });

  it('waits for a year typed digit by digit', () => {
    expect(key(new Date('0020-09-20T04:00Z').getTime())).toBeUndefined();
  });
});

describe('sunDetails', () => {
  const samples = sunSamples(east, [], 0).slice(0, 5);

  it('tells sun, shade, night and no data apart', () => {
    const details = sunDetails(samples, {
      azimuth: [90, 90, 90, 90, 90],
      altitude: [30, 5, -4, 10, 0],
      horizon: [5, 8, null, null, 0.1],
    });

    expect(details[SUN_DETAIL]!.map(({ value }) => parseSun(value))).toEqual([
      { sky: 'sun', altitude: 30, azimuth: 90 },
      { sky: 'shade', altitude: 5, azimuth: 90 },
      { sky: 'night', altitude: -4, azimuth: 90 },
      // The disc's upper limb alone is over the skyline.
      { sky: 'sun', altitude: 0, azimuth: 90 },
    ]);
  });

  it('knows the highest sun that is out', () => {
    expect(
      maxAltitude(
        sunDetails(samples, {
          azimuth: [90, 90, 90],
          altitude: [12.3, 40, -4],
          horizon: [5, 50, null],
        }),
      ),
    ).toBe(13);

    expect(maxAltitude({})).toBe(0);
  });

  it('has no sun in a tunnel', () => {
    const [sample] = samples;

    const details = sunDetails([{ ...sample!, tunnel: true }], {
      azimuth: [90],
      altitude: [30],
      horizon: [5],
    });

    expect(parseSun(details[SUN_DETAIL]![0]!.value)?.sky).toBe('shade');
  });

  it('colors the route, and leaves it plain until computed', () => {
    const all = sunSamples(east, [], 0);

    const details = sunDetails(all, {
      azimuth: all.map(() => 180),
      altitude: all.map(() => 30),
      horizon: all.map(() => 0),
    });

    for (const colorizer of [
      sunHeightColorizer,
      sunDirectionColorizer,
      sunGlareColorizer,
    ]) {
      expect(
        colorizer.compute(routeColorizeFeatures(east, null, details))[0]!
          .length,
      ).toBeGreaterThan(1);

      expect(colorizer.compute(routeColorizeFeatures(east))).toEqual([]);
    }
  });
});

describe('sun colors', () => {
  const colors = (
    colorizer: typeof sunHeightColorizer,
    altitude: number,
    azimuths: number[],
    options?: Parameters<typeof colorizer.compute>[1],
  ) => {
    const all = sunSamples(east, [], 0);

    const details = sunDetails(all, {
      azimuth: all.map((_, i) => azimuths[i % azimuths.length]!),
      altitude: all.map(() => altitude),
      horizon: all.map(() => 0),
    });

    return new Set(
      colorizer
        .compute(routeColorizeFeatures(east, null, details), options)[0]!
        .map(({ color }) => Number(color.toFixed(2))),
    );
  };

  it('ends the height where it is set to', () => {
    expect(
      colors(sunHeightColorizer, 20, [0], {
        sunOptions: { heightScale: 20, sides: true },
      }),
    ).toEqual(new Set([1]));

    expect([...colors(sunHeightColorizer, 20, [0])][0]).toBeLessThan(0.8);
  });

  it('paints left and right alike when asked to', () => {
    const at = (azimuth: number, sides: boolean) => [
      ...colors(sunDirectionColorizer, 20, [azimuth], {
        sunOptions: { heightScale: 90, sides },
      }),
    ];

    // The way goes east.
    expect(at(0, false)).toHaveLength(1);

    expect(at(0, false)[0]).toBeCloseTo(at(180, false)[0]!, 1);

    expect(at(0, true)).not.toEqual(at(180, true));
  });

  it('blends from sample to sample, but not into the shade', () => {
    const all = sunSamples(east, [], 0);

    const details = sunDetails(all, {
      // From 20° left of the way to 20° right of it, by the shortest way round.
      azimuth: all.map((_, i) => 70 + (40 * i) / (all.length - 1)),
      altitude: all.map(() => 20),
      horizon: all.map((_, i) => (i < 5 ? 40 : 0)),
    });

    const [points] = sunDirectionColorizer.compute(
      routeColorizeFeatures(east, null, details),
    );

    const jumps = points!.flatMap((point, i) => {
      const next = points![i + 1];

      return next && Math.abs(next.color - point.color) > 0.02
        ? [{ point, next }]
        : [];
    });

    // Out of the shade, and over the wheel's seam.
    expect(jumps).toHaveLength(2);

    for (const { point, next } of jumps) {
      expect(next.lon).toBeCloseTo(point.lon, 9);
    }

    expect(jumps[1]!.point.color).toBeCloseTo(1, 3);

    expect(jumps[1]!.next.color).toBeGreaterThan(SHADE_END);

    expect(jumps[1]!.next.color).toBeCloseTo(SHADE_END, 3);
  });

  it('darkens through the twilight, then stays as it is', () => {
    const all = sunSamples(east, [], 0);

    const details = sunDetails(all, {
      azimuth: all.map(() => 270),
      altitude: all.map((_, i) => -1 - i),
      horizon: all.map(() => 0),
    });

    for (const colorizer of [sunHeightColorizer, sunDirectionColorizer]) {
      const [points] = colorizer.compute(
        routeColorizeFeatures(east, null, details),
      );

      const values = points!.map(({ color }) => color);

      expect(values[0]).toBeLessThan(SHADE_END);

      expect(values.at(-1)).toBe(0);

      for (const [i, value] of values.slice(1).entries()) {
        expect(value).toBeLessThanOrEqual(values[i]!);

        expect(values[i]! - value).toBeLessThan(0.02);
      }
    }
  });

  // Steps of about 75 m, by turns north-east and south-east.
  const winding = alternative(
    Array.from({ length: 21 }, (_, i) => [
      17 + i * 0.00071,
      48 + (i % 2) * 0.00047,
    ]),
  );

  const sunOver = (azimuth: number) => {
    const all = sunSamples(winding, [], 0);

    return routeColorizeFeatures(
      winding,
      null,
      sunDetails(all, {
        azimuth: all.map(() => azimuth),
        altitude: all.map(() => 0),
        horizon: all.map(() => -1),
      }),
    );
  };

  it('turns the sun at the bend itself', () => {
    const [points] = sunGlareColorizer.compute(sunOver(45), { zoom: 20 });

    const color = (lon: number) =>
      points!.find((point) => Math.abs(point.lon - lon) < 0.00025)!.color;

    // Ahead in the middle of the first step, from the left in that of the next.
    expect(color(17 + 0.5 * 0.00071)).toBeCloseTo(SHADE_END, 1);

    expect(color(17 + 1.5 * 0.00071)).toBeCloseTo(0.58, 1);
  });

  it('smooths a winding way when zoomed out', () => {
    const swing = (zoom: number) => {
      // Without the ends, where the reach is cut short.
      const colors = sunGlareColorizer
        .compute(sunOver(0), { zoom })[0]!
        .filter(({ lon }) => lon > 17.005 && lon < 17.009)
        .map(({ color }) => color);

      return Math.max(...colors) - Math.min(...colors);
    };

    expect(swing(18)).toBeGreaterThan(0.3);

    expect(swing(13)).toBeLessThan(swing(18) / 2);
  });
});

describe('glareAngle', () => {
  it.each([
    [0, 0, 0],
    [0, 30, 30],
    [90, 30, 90],
    [270, 30, 90],
    [180, 10, 170],
    [45, 90, 90],
  ])('turn %d, altitude %d: %d', (turn, altitude, is) => {
    expect(glareAngle({ turn, altitude })).toBeCloseTo(is);
  });
});
