import { describe, expect, it } from 'vitest';
import { polygonsOverlap, tileKeysInView } from './viewTiles.js';

describe('tileKeysInView', () => {
  it('names the tiles over a box at the tile zoom for its size', () => {
    // MapLibre zoom 0 over 256 px tiles is tile zoom 1.
    expect(tileKeysInView('X', [-180, -85, 180, 85], 0, 256, 18)).toEqual([
      'X/1/0/0',
      'X/1/0/1',
      'X/1/1/0',
      'X/1/1/1',
    ]);
  });

  it('keeps to the deepest zoom the source has', () => {
    expect(
      tileKeysInView('X', [17.1, 48.14, 17.1001, 48.1401], 20, 256, 18)?.[0],
    ).toMatch(/^X\/18\//);
  });

  it('wraps the columns past the antimeridian', () => {
    const keys = tileKeysInView('X', [170, -10, 190, 10], 1, 256, 18);

    expect(keys?.map((k) => k.split('/')[2])).toEqual(
      expect.arrayContaining(['3', '0']),
    );
  });

  it('gives up on a view too wide to name tile by tile', () => {
    expect(tileKeysInView('X', [-180, -85, 180, 85], 8, 256, 18)).toBe(null);
  });
});

describe('polygonsOverlap', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('tells a touching diamond from one off the corner', () => {
    const diamond = (cx: number, cy: number) => [
      { x: cx, y: cy - 3 },
      { x: cx + 3, y: cy },
      { x: cx, y: cy + 3 },
      { x: cx - 3, y: cy },
    ];

    expect(polygonsOverlap(square, diamond(12, 5))).toBe(true);

    // Inside the square's bbox corner region, yet apart from the square.
    expect(polygonsOverlap(square, diamond(14, 14))).toBe(false);
  });
});

describe('tileKeysInView with reaches', () => {
  it('drops the tiles the test says are off screen', () => {
    const all = tileKeysInView('X', [-1, 0, 1, 1], 7, 256, 18);

    const some = tileKeysInView(
      'X',
      [0, 0, 1, 1],
      7,
      256,
      18,
      ([west]) => west >= 0,
    );

    expect(all!.length).toBeGreaterThan(some!.length);
  });
});
