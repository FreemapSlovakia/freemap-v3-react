import { describe, expect, it } from 'vitest';
import type { RoutePoint } from './actions.js';
import { pointFigures, summaryFigures } from './routeFigures.js';
import { alternative } from './routeFixtures.js';

const point = (lat: number, shaping?: true): RoutePoint => ({
  lat,
  lon: 20,
  ...(shaping && { shaping }),
});

const leg = alternative([
  [20, 49],
  [20, 50],
]).legs[0]!;

const routeOf = (points: RoutePoint[]) => ({
  points,
  alternative: {
    distance: 100 * (points.length - 1),
    duration: 60 * (points.length - 1),
    legs: points.slice(1).map(() => leg),
  },
  mode: 'route' as const,
  waypoints: [],
  heights: points.map((_, i) => ({
    ele: 500 + i,
    climb: { up: i * 10, down: i },
    unknown: 0,
  })),
});

describe('route figures', () => {
  it('has no last stretch over shaping points alone', () => {
    const figures = summaryFigures(
      routeOf([point(0), point(1, true), point(2)]),
    );

    expect(figures).toMatchObject({
      distance: 200,
      climb: { up: 20, down: 2 },
    });

    expect(figures?.distanceDiff).toBeUndefined();

    expect(figures?.durationDiff).toBeUndefined();

    expect(figures?.climbDiff).toBeUndefined();
  });

  it('has none at the first stop, past a shaping point', () => {
    const figures = pointFigures(
      1,
      routeOf([point(0), point(1, true), point(2), point(3)]),
    );

    expect(figures).toMatchObject({ distance: 200, ele: 502 });

    expect(figures.distanceDiff).toBeUndefined();

    expect(figures.climbDiff).toBeUndefined();
  });

  it('counts from the last stop, over shaping points', () => {
    expect(
      summaryFigures(routeOf([point(0), point(1), point(2, true), point(3)])),
    ).toMatchObject({
      distance: 300,
      distanceDiff: 200,
      durationDiff: 120,
      climbDiff: { up: 20, down: 2 },
    });
  });
});
