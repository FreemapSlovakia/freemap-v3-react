import { describe, expect, it } from 'vitest';
import { ageColor, ratingColor } from './colorScales.js';
import { marbleColor, marbleSortKey, thinOrder } from './galleryStyle.js';
import { GALLERY_COLOR, MUTED_COLOR, NO_DATA_COLOR } from './marbleColors.js';

const ctx = { now: 1_800_000_000, myUserId: 7 };

describe('marbleColor', () => {
  it('samples the rating scale end to end', () => {
    const expression = marbleColor('rating', ctx) as unknown[];

    expect(expression.slice(0, 3)).toEqual([
      'interpolate',
      ['linear'],
      ['coalesce', ['to-number', ['get', 'rating']], 0],
    ]);

    expect(expression.slice(3, 5)).toEqual([0, ratingColor(0)]);

    expect(expression.slice(-2)).toEqual([5, ratingColor(5)]);
  });

  it('greys a photo without the date, and samples the age scale', () => {
    const [kind, condition, scale, fallback] = marbleColor(
      'takenAt',
      ctx,
    ) as unknown[];

    expect([kind, condition, fallback]).toEqual([
      'case',
      ['has', 'takenAt'],
      NO_DATA_COLOR,
    ]);

    expect((scale as unknown[]).slice(-2)).toEqual([1, ageColor(1)]);
  });

  it("marks one's own photos, Commons ones never", () => {
    expect(marbleColor('mine', ctx)).toEqual([
      'case',
      ['all', ['==', ['get', 'source'], 0], ['==', ['get', 'userId'], 7]],
      GALLERY_COLOR,
      MUTED_COLOR,
    ]);
  });

  it('is the one fill without a mode, own photos on top', () => {
    expect(marbleColor(null, ctx)).toBe(GALLERY_COLOR);

    expect(marbleSortKey(null, null)).toEqual([
      'case',
      ['==', ['get', 'source'], 0],
      1,
      0,
    ]);
  });
});

describe('thinOrder', () => {
  it('names the order the dots are stacked in', () => {
    expect(thinOrder('rating')).toBe('rating');

    expect(thinOrder('mine')).toBe('mine');

    expect(thinOrder('premium')).toBe('premium');

    // Modes without an order of their own stack own photos on top.
    expect(thinOrder('season')).toBe('own');

    expect(thinOrder(null)).toBe('own');
  });
});
