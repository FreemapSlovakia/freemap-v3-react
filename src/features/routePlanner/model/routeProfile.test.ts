import { describe, expect, it } from 'vitest';
import { alternative, sampledLine, step } from './routeFixtures.js';
import {
  climbBetween,
  routeClock,
  routeHeights,
  routeProfile,
} from './routeProfile.js';

const OFF = { despikeWindow: 0, ditchFillWindow: 0 };

// ~1.1 km per 0.01° of latitude.
const at = (
  i: number,
  ele?: number,
): [number, number] | [number, number, number] =>
  ele === undefined ? [20, 49 + i * 0.01] : [20, 49 + i * 0.01, ele];

describe('routeProfile', () => {
  it('takes the router’s elevation without a render line', () => {
    const points = routeProfile(
      alternative([at(0, 500), at(1, 600), at(2, 550)]),
      null,
      OFF,
    );

    expect(points.map(({ ele }) => ele)).toEqual([500, 600, 550]);

    expect(points.at(-1)).toMatchObject({ climbUp: 100, climbDown: 50 });
  });

  it('prefers the render line', () => {
    const points = routeProfile(
      alternative([at(0, 500), at(1, 600)]),
      sampledLine([at(0, 510), at(1, 610)]),
      OFF,
    );

    expect(points.map(({ ele }) => ele)).toEqual([510, 610]);
  });

  it('has distances alone where the router gave no elevation', () => {
    const points = routeProfile(alternative([at(0), at(1)]), null, {
      despikeWindow: 50,
      ditchFillWindow: 50,
    });

    expect(points.map(({ ele }) => ele)).toEqual([Number.NaN, Number.NaN]);

    expect(points[1]!.distance).toBeGreaterThan(1000);
  });
});

describe('routeClock', () => {
  const route = {
    distance: 200,
    duration: 120,
    legs: [
      { distance: 100, duration: 60, steps: [step([at(0), at(1)])] },
      { distance: 100, duration: 60, steps: [step([at(1), at(2)])] },
    ],
  };

  const total = routeProfile(route, null, OFF).at(-1)!.distance;

  it('reads the moving time', () => {
    const clock = routeClock(route, [], undefined);

    expect(clock(0)).toBe(0);

    expect(clock(total / 4)).toBeCloseTo(30, 0);

    expect(clock(total)).toBeCloseTo(120, 0);
  });

  it('counts a stop past it only', () => {
    const clock = routeClock(route, [{ kind: 'pause', minutes: 10 }], 0);

    expect(clock(total * 0.25)).toBeCloseTo(30, 0);

    expect(clock(total * 0.75)).toBeCloseTo(690, 0);
  });

  it('has no time where the router gave no duration', () => {
    const clock = routeClock(
      {
        ...route,
        legs: [
          {
            distance: 100,
            duration: Number.NaN,
            steps: [{ ...step([at(0), at(1)]), duration: Number.NaN }],
          },
        ],
      },
      [],
      undefined,
    );

    expect(clock(500)).toBeUndefined();
  });
});

describe('routeHeights', () => {
  const route = {
    distance: 200,
    duration: 120,
    legs: [
      {
        distance: 100,
        duration: 60,
        steps: [step([at(0, 500), at(1, 600)]), step([at(1, 600), at(2, 550)])],
      },
      { distance: 100, duration: 60, steps: [step([at(2, 550), at(3, 700)])] },
    ],
  };

  it('reads the start and the end of each leg', () => {
    const heights = routeHeights(route, routeProfile(route, null, OFF));

    expect(heights.map(({ ele }) => ele && Math.round(ele))).toEqual([
      500, 550, 700,
    ]);

    const last = climbBetween(heights, 1, 2);

    expect(last?.up).toBeCloseTo(150, 3);

    expect(last?.down).toBeCloseTo(0, 3);

    expect(climbBetween(heights, 0, 3)).toBeUndefined();
  });

  it('knows no climb over a leg without elevation', () => {
    const mixed = {
      ...route,
      legs: [
        ...route.legs,
        { distance: 100, duration: 60, steps: [step([at(3), at(4)])] },
        {
          distance: 100,
          duration: 60,
          steps: [step([at(4, 700), at(5, 650), at(6, 600)])],
        },
      ],
    };

    const heights = routeHeights(mixed, routeProfile(mixed, null, OFF));

    expect(climbBetween(heights, 0, 2)).toBeDefined();

    expect(climbBetween(heights, 2, 3)).toBeUndefined();

    // Its start is the last point of the leg without.
    expect(climbBetween(heights, 3, 4)).toBeUndefined();

    expect(climbBetween(heights, 0, 4)).toBeUndefined();
  });

  it('has none without any elevation', () => {
    const flat = alternative([at(0), at(1)]);

    expect(routeHeights(flat, routeProfile(flat, null, OFF))).toEqual([]);
  });
});
