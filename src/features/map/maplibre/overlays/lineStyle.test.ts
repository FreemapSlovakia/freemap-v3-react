import { describe, expect, it } from 'vitest';
import { lineDashArray } from './lineStyle.js';

describe('lineDashArray', () => {
  it('repeats an odd-length list, in line widths', () => {
    expect(lineDashArray([9], 3, 'butt')).toEqual([3, 3]);

    expect(lineDashArray([6, 3, 3], 3, 'round')).toEqual([2, 1, 1, 2, 1, 1]);
  });

  it('lengthens each dash into its gap by a width for a square cap', () => {
    expect(lineDashArray([10, 10], 5, 'square')).toEqual([3, 1]);

    expect(lineDashArray([10, 2], 5, 'square')).toEqual([3, 0]);
  });

  it('gives none for a solid line', () => {
    expect(lineDashArray([], 5, 'round')).toBeUndefined();
  });
});
