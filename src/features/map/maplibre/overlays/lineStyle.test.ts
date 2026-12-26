import { describe, expect, it } from 'vitest';
import { lineDashArray, wholeDashArray } from './lineStyle.js';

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

describe('wholeDashArray', () => {
  const sum = (a: number[]) => a.reduce((s, d) => s + d, 0);

  it('repeats a pattern to a whole length', () => {
    const dash = wholeDashArray([0, 10 / 6]);

    expect(dash).toHaveLength(6);

    expect(Math.trunc(sum(dash))).toBe(5);

    expect(dash[1]).toBeCloseTo(10 / 6);
  });

  it('keeps a whole pattern as it is', () => {
    expect(Math.trunc(sum(wholeDashArray([1, 1])))).toBe(2);

    expect(wholeDashArray([1, 1])).toHaveLength(2);
  });

  it('stretches a pattern no few repeats make whole', () => {
    const dash = wholeDashArray([0, 0.3141]);

    const length = sum(dash);

    expect(length).toBeLessThanOrEqual(8 + 1e-5);

    expect(length - Math.trunc(length)).toBeLessThan(1e-5);
  });

  it('repeats a pattern at most 8 line widths long', () => {
    // Seven repeats would be whole, but 8 long.
    const dash = wholeDashArray([5 / 7, 3 / 7]);

    expect(sum(dash)).toBeLessThanOrEqual(8 + 1e-5);
  });
});
