import { describe, expect, it } from 'vitest';
import { colorizedRuns } from './colorizedRuns.js';

const palette = [
  { r: 0, g: 0, b: 0, t: 0 },
  { r: 200, g: 100, b: 0, t: 1 },
];

describe('colorizedRuns', () => {
  it('draws a run as one line, its gradient stepping between the points', () => {
    const { runs } = colorizedRuns(
      [
        [
          { lat: 0, lon: 0, color: 0 },
          { lat: 0, lon: 1, color: 0 },
          { lat: 0, lon: 2, color: 1 },
          { lat: 0, lon: 3, color: 1 },
        ],
      ],
      palette,
    );

    expect(runs).toHaveLength(1);

    expect(runs[0]?.line.geometry.coordinates).toHaveLength(4);

    const [, , first, ...stops] = runs[0]!.gradient as unknown[];

    expect(first).toBe('rgb(0 0 0)');

    // The middle stretch steps from one end's color to the other's.
    expect(stops.filter((_, i) => i % 2 === 1)).toEqual([
      'rgb(25 13 0)',
      'rgb(75 38 0)',
      'rgb(125 63 0)',
      'rgb(175 88 0)',
      'rgb(200 100 0)',
    ]);

    expect(stops[0]).toBeCloseTo(1 / 3);

    expect(stops.at(-2)).toBeCloseTo(2 / 3);
  });

  it('changes color at once where two points share a place', () => {
    const { runs } = colorizedRuns(
      [
        [
          { lat: 0, lon: 0, color: 1 },
          { lat: 0, lon: 0, color: 0 },
          { lat: 0, lon: 1, color: 0 },
          { lat: 0, lon: 1, color: 1 },
          { lat: 0, lon: 2, color: 1 },
        ],
      ],
      palette,
    );

    expect(runs[0]?.gradient).toEqual([
      'step',
      ['line-progress'],
      'rgb(0 0 0)',
      0.5,
      'rgb(200 100 0)',
    ]);
  });

  it('draws a gap transparent, and gives it to the no-data lines', () => {
    const { runs, noData } = colorizedRuns(
      [
        [
          { lat: 0, lon: 0, color: 0.5 },
          { lat: 0, lon: 1, color: 0.5 },
          { lat: 0, lon: 2, color: 0, gap: true },
        ],
      ],
      palette,
    );

    expect(runs[0]?.gradient).toEqual([
      'step',
      ['line-progress'],
      'rgb(100 50 0)',
      0.5,
      'rgba(0, 0, 0, 0)',
    ]);

    expect(noData.features.map((f) => f.properties.index)).toEqual([0]);
  });

  it('gives a line of one color the stop MapLibre asks for', () => {
    const { runs } = colorizedRuns(
      [
        [
          { lat: 0, lon: 0, color: 0.5 },
          { lat: 0, lon: 1, color: 0.5 },
        ],
      ],
      palette,
    );

    const color = runs[0]?.gradient[2];

    expect(runs[0]?.gradient).toEqual([
      'step',
      ['line-progress'],
      color,
      1,
      color,
    ]);
  });

  it('gives no run for a line without a value or without a length', () => {
    const { runs } = colorizedRuns(
      [
        [
          { lat: 0, lon: 0, color: 0, gap: true },
          { lat: 0, lon: 1, color: 0, gap: true },
        ],
        [
          { lat: 0, lon: 0, color: 0.5 },
          { lat: 0, lon: 0, color: 0.5 },
        ],
      ],
      palette,
    );

    expect(runs).toEqual([]);
  });
});
