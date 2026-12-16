import { describe, expect, it } from 'vitest';
import { wedgeAlpha } from './marbleImages.js';

describe('wedgeAlpha', () => {
  it('is even within the field of view, stronger where narrow', () => {
    expect(wedgeAlpha(90, 0)).toBe(wedgeAlpha(90, 45));

    expect(wedgeAlpha(90, 46)).toBe(0);

    expect(wedgeAlpha(30, 0)).toBeGreaterThan(wedgeAlpha(90, 0));
  });

  it('fades to the sides where it is unknown', () => {
    expect(wedgeAlpha(null, 0)).toBeGreaterThan(wedgeAlpha(null, 30));

    expect(wedgeAlpha(null, 60)).toBe(0);
  });
});
