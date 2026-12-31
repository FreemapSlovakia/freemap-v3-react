import { describe, expect, it } from 'vitest';
import { INACTIVE_ALTERNATIVE_COLOR, STEP_MODE_COLORS } from './routeColors.js';
import { alternative, step } from './routeFixtures.js';
import {
  routeLines,
  routePointMarkers,
  straightLegStart,
} from './routeMapFeatures.js';

const twoLegs = {
  ...alternative([
    [0, 0],
    [1, 0],
  ]),
  legs: [
    {
      distance: 100,
      duration: 60,
      steps: [
        step([
          [0, 0],
          [1, 0],
        ]),
      ],
    },
    {
      distance: 100,
      duration: 60,
      steps: [
        { ...step([[1, 0]]), mode: 'foot' as const },
        {
          ...step([
            [1, 0],
            [2, 0],
          ]),
          mode: 'manual' as const,
        },
      ],
    },
  ],
};

describe('straightLegStart', () => {
  const points = [
    { lat: 0.1, lon: 0 },
    { lat: 0.1, lon: 2 },
  ];

  it('is where the routed line ends, off the point', () => {
    expect(straightLegStart(points, twoLegs, 'start')).toEqual({
      lat: 0,
      lon: 0,
    });

    expect(straightLegStart(points, twoLegs, 'finish')).toEqual({
      lat: 0,
      lon: 2,
    });
  });

  it('is the point itself with no route', () => {
    expect(straightLegStart(points, undefined, 'finish')).toBe(points[1]);

    expect(straightLegStart([], undefined, 'finish')).toBeUndefined();
  });
});

describe('routeLines', () => {
  it("colors the active alternative's steps by mode, the others grey, the active on top", () => {
    const lines = routeLines([twoLegs, twoLegs], 1, undefined);

    expect(lines.map((line) => line.properties.color)).toEqual([
      INACTIVE_ALTERNATIVE_COLOR,
      INACTIVE_ALTERNATIVE_COLOR,
      STEP_MODE_COLORS.foot,
      STEP_MODE_COLORS.manual,
    ]);

    expect(lines.map((line) => line.properties.order)).toEqual([0, 0, 1, 1]);
  });

  it('drops a step without a line and dots a manual one', () => {
    const lines = routeLines([twoLegs], 0, undefined);

    expect(lines.map((line) => line.properties.id)).toEqual(['0/0', '0/1']);

    expect(lines.map((line) => line.properties.dotted)).toEqual([false, true]);
  });

  it('selects the legs of the selected stretch, on the active alternative only', () => {
    const lines = routeLines([twoLegs, twoLegs], 0, [1, 1]);

    expect(
      lines.map((line) => `${line.properties.id}:${line.properties.selected}`),
    ).toEqual(['1/0:false', '1/1:false', '0/0:false', '0/1:true']);
  });
});

describe('routePointMarkers', () => {
  const at = { lat: 0, lon: 0 };

  const mark = (
    points: Parameters<typeof routePointMarkers>[0],
    options: Partial<Parameters<typeof routePointMarkers>[1]> = {},
  ) =>
    routePointMarkers(points, {
      finishOnly: false,
      mode: 'route',
      waypoints: [],
      ...options,
    }).map(({ kind, number, shaping, order }) =>
      [kind, number ?? '-', shaping ? 'shaping' : '', order].join(' ').trim(),
    );

  it('numbers the stops between the ends, the shaping points left out', () => {
    expect(mark([at, { ...at, shaping: true }, at, at])).toEqual([
      'start -  10',
      'stop - shaping 0',
      'stop 1  1',
      'finish -  10',
    ]);
  });

  it('leaves a stop unnumbered until the router has ordered it', () => {
    expect(mark([at, at, at], { mode: 'roundtrip' })).toEqual([
      'start -  10',
      'stop -  1',
      'stop -  1',
    ]);
  });

  it('leaves the first point unnumbered where only a finish is set', () => {
    expect(mark([at, at], { finishOnly: true })).toEqual([
      'stop -  1',
      'finish -  10',
    ]);
  });
});
