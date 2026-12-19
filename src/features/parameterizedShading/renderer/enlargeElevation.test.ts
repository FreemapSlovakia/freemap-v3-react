import { describe, expect, it } from 'vitest';
import { enlargeElevation } from './enlargeElevation.js';

const BORDER = 2;

const SIDE = 256 + 2 * BORDER;

const tile = (height: (x: number, y: number) => number) => ({
  side: SIDE,
  border: BORDER,
  heights: Float32Array.from({ length: SIDE * SIDE }, (_, i) =>
    height((i % SIDE) - BORDER, Math.floor(i / SIDE) - BORDER),
  ),
});

describe('enlargeElevation', () => {
  it('keeps a slope, each part in its place', () => {
    const { heights, side, border } = enlargeElevation(
      tile((x, y) => 3 * x + 5 * y),
      { x: 1, y: 2, parts: 4, border: 2 },
    );

    expect([side, border, heights.length]).toEqual([260, 2, 260 * 260]);

    const at = (x: number, y: number) =>
      heights[(y + border) * side + x + border];

    // Pixel centres: the part's pixel 10 lies at (256 + 10.5) / 4 - 0.5.
    expect(at(10, 20)).toBeCloseTo(
      3 * ((256 + 10.5) / 4 - 0.5) + 5 * ((512 + 20.5) / 4 - 0.5),
      3,
    );
  });

  it('has no data only where the nearest cell has none', () => {
    const { heights, side, border } = enlargeElevation(
      tile((x) => (x < 64 ? Number.NaN : 100)),
      { x: 0, y: 0, parts: 2, border: 2 },
    );

    const at = (x: number) => heights[(50 + border) * side + x + border];

    expect(at(127)).toBeNaN();

    expect(at(128)).toBe(100);

    expect(at(200)).toBeCloseTo(100, 3);
  });
});
