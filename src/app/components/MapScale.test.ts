import { describe, expect, it } from 'vitest';
import { roundScale } from './MapScale.js';

describe('roundScale', () => {
  it('rounds down to 1, 2, 3 or 5 times a power of ten', () => {
    expect(roundScale(1.4)).toBe(1);

    expect(roundScale(27)).toBe(20);

    expect(roundScale(470)).toBe(300);

    expect(roundScale(5400)).toBe(5000);

    expect(roundScale(9999)).toBe(5000);
  });
});
