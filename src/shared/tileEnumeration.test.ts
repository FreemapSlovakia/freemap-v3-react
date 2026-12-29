import { describe, expect, it } from 'vitest';
import {
  boundsWithinTiles,
  enumerateTilesInBbox,
  tileRangesInBbox,
} from './tileEnumeration.js';

describe('tileRangesInBbox at the edges of the world', () => {
  it('ends at the last rows where the bounds take in a pole', () => {
    expect(tileRangesInBbox([-180, -90, 180, 90], 2, 2)).toEqual([
      { zoom: 2, minX: 0, maxX: 3, minY: 0, maxY: 3, count: 16 },
    ]);
  });

  it('lists every tile of the world once', () => {
    expect([...enumerateTilesInBbox([-180, -90, 180, 90], 0, 2)]).toHaveLength(
      1 + 4 + 16,
    );
  });

  it('leaves bounds inside the world as they are', () => {
    expect(boundsWithinTiles([17, 48, 19, 50])).toEqual([17, 48, 19, 50]);
  });
});
