import { describe, expect, it } from 'vitest';
import { BRIGHTNESS_STEPS, brightnessRange } from './brightness.js';

describe('brightness', () => {
  it('leaves step 0 alone', () => {
    expect(brightnessRange(0)).toEqual([0, 1]);
  });

  it('darkens white to 0.2 and lightens black to 0.8 at the ends', () => {
    expect(brightnessRange(-BRIGHTNESS_STEPS)[1]).toBeCloseTo(0.2);
    expect(brightnessRange(BRIGHTNESS_STEPS)[0]).toBeCloseTo(0.8);
  });
});
