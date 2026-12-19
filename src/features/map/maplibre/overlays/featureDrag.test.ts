import { describe, expect, it } from 'vitest';
import { nearestOnSegment } from './featureDrag.js';

describe('nearestOnSegment', () => {
  const a = { x: 0, y: 0 };

  const b = { x: 10, y: 0 };

  it('drops a perpendicular onto the segment', () => {
    expect(nearestOnSegment({ x: 4, y: 3 }, a, b)).toEqual({
      x: 4,
      y: 0,
      d: 3,
    });
  });

  it('keeps to its ends', () => {
    expect(nearestOnSegment({ x: 13, y: 4 }, a, b)).toEqual({
      x: 10,
      y: 0,
      d: 5,
    });
  });

  it('takes a segment of no length for its point', () => {
    expect(nearestOnSegment({ x: 3, y: 4 }, a, a)).toEqual({
      x: 0,
      y: 0,
      d: 5,
    });
  });
});
