import { describe, expect, it } from 'vitest';
import { rasterFeatureScale } from './tileScale.js';

describe('rasterFeatureScale', () => {
  it('takes the nearest doubling or halving', () => {
    expect([0.5, 0.7, 0.8, 1, 1.4, 1.5, 2, 2.8, 2.9, 4].map(rasterFeatureScale))
      // Nearest by ratio.
      .toEqual([0.5, 0.5, 1, 1, 1, 2, 2, 2, 4, 4]);
  });
});
