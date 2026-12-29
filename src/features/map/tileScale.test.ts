import { describe, expect, it } from 'vitest';
import {
  drawnMinZoom,
  rasterFeatureScale,
  wholeFeatureScale,
} from './tileScale.js';

describe('wholeFeatureScale', () => {
  it('takes the nearest doubling or halving', () => {
    expect([0.5, 0.7, 0.8, 1, 1.4, 1.5, 2, 2.8, 2.9, 4].map(wholeFeatureScale))
      // Nearest by ratio.
      .toEqual([0.5, 0.5, 1, 1, 1, 2, 2, 2, 4, 4]);
  });
});

describe('rasterFeatureScale', () => {
  it('is whole only for pixel-exact tiles', () => {
    expect(rasterFeatureScale(1.3, false)).toBe(1.3);
    expect(rasterFeatureScale(1.3, true)).toBe(1);
  });
});

describe('drawnMinZoom', () => {
  const tile = { technology: 'tile', minZoom: 5 };

  it('rises by the levels tiles are enlarged by', () => {
    expect([0.5, 1, 1.4, 1.5, 4].map((s) => drawnMinZoom(tile, s, 2))).toEqual([
      5, 5, 5, 6, 7,
    ]);
  });

  it('stays for what is not enlarged', () => {
    expect(drawnMinZoom({ technology: 'wms', minZoom: 5 }, 4, 2)).toBe(5);
    expect(drawnMinZoom({ ...tile, scaleWithDpi: true }, 4, 2)).toBe(5);
    expect(drawnMinZoom({ technology: 'tile' }, 4, 2)).toBeUndefined();
  });
});
