import { describe, expect, it } from 'vitest';
import {
  BRIGHTNESS_STEPS,
  brightnessFilter,
  brightnessRange,
} from './brightness.js';

// What a channel value becomes under a CSS `brightness()`/`contrast()` chain.
function applyFilter(filter: string, x: number): number {
  let v = x;

  for (const [, fn, arg] of filter.matchAll(/(\w+)\(([^)]+)\)/g)) {
    const k = Number(arg);

    v = fn === 'brightness' ? v * k : (v - 0.5) * k + 0.5;
  }

  return v;
}

describe('brightness', () => {
  it('maps a channel to the same value in both forms', () => {
    for (let step = -BRIGHTNESS_STEPS; step <= BRIGHTNESS_STEPS; step++) {
      const [min, max] = brightnessRange(step);

      for (const x of [0, 0.3, 1]) {
        expect(applyFilter(brightnessFilter(step), x)).toBeCloseTo(
          min + (max - min) * x,
        );
      }
    }
  });

  it('leaves step 0 alone', () => {
    expect(brightnessRange(0)).toEqual([0, 1]);
    expect(brightnessFilter(0)).toBe('');
  });

  it('darkens white to 0.2 and lightens black to 0.8 at the ends', () => {
    expect(brightnessRange(-BRIGHTNESS_STEPS)[1]).toBeCloseTo(0.2);
    expect(brightnessRange(BRIGHTNESS_STEPS)[0]).toBeCloseTo(0.8);
  });
});
