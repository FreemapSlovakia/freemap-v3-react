import { describe, expect, it } from 'vitest';
import { longestLineMiddle } from './longestLineMiddle.js';

describe('longestLineMiddle', () => {
  it('halves the longest line by its length, not its points', () => {
    const short = [
      [10, 0],
      [11, 0],
    ];

    const long = [
      [0, 0],
      [0, 1],
      [0, 4],
    ];

    const [lon, lat] = longestLineMiddle([short, long])!;

    expect(lon).toBeCloseTo(0);
    expect(lat).toBeCloseTo(2);

    // The same from what it remembers.
    expect(longestLineMiddle([short, long])).toEqual([lon, lat]);
  });

  it('has none where no line has two points', () => {
    expect(longestLineMiddle([])).toBeUndefined();
    expect(longestLineMiddle([[[1, 2]]])).toBeUndefined();
  });
});
