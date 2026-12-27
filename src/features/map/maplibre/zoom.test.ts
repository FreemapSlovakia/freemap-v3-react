import { describe, expect, it } from 'vitest';
import { globeSize, settleOnGlobe, snapGestureZoom } from './zoom.js';

describe('snapGestureZoom', () => {
  it('takes a whole step for a small zoom in or out', () => {
    expect(snapGestureZoom(13.2, 13, 1)).toBe(14);
    expect(snapGestureZoom(12.8, 13, 1)).toBe(12);
  });

  it('snaps a drift too small to be meant back', () => {
    expect(snapGestureZoom(13.02, 13, 1)).toBe(13);
  });

  it('keeps a zoom already on the grid', () => {
    expect(snapGestureZoom(15, 13, 1)).toBe(15);
    expect(snapGestureZoom(15.0000001, 13, 1)).toBe(15);
  });

  it('follows a finer step', () => {
    expect(snapGestureZoom(13.1, 13, 0.25)).toBe(13.25);
    expect(snapGestureZoom(12.9, 13, 0.5)).toBe(12.5);
  });

  it('leaves a free zoom alone', () => {
    expect(snapGestureZoom(13.2, 13, 0)).toBe(13.2);
  });
});

describe('settleOnGlobe', () => {
  it('goes to the next step in the direction of the gesture', () => {
    expect(settleOnGlobe(3.7, 0.3, 1)).toBe(4);
    expect(settleOnGlobe(3.2, -0.2, 1)).toBe(3);
  });

  it('takes no second step where the zoom ended past its first', () => {
    expect(settleOnGlobe(6.2, 1.33, 1)).toBe(6);
    expect(settleOnGlobe(2.8, -1.3, 1)).toBe(3);
  });

  it('leaves a zoom near a step where it is', () => {
    expect(settleOnGlobe(4.03, 1, 1)).toBe(4.03);
  });

  it('sees no zoom in a turn over the pole', () => {
    expect(globeSize(1.9, 90)).toBeCloseTo(globeSize(1.9, 85.1), 5);
    expect(globeSize(1.9, -89)).toBeCloseTo(globeSize(1.9, 86), 5);
  });

  it('leaves the zoom of a globe that was only turned', () => {
    const grown = globeSize(6.4, 30) - globeSize(5.82, 54.6);

    expect(Math.abs(grown)).toBeLessThan(0.02);
    expect(settleOnGlobe(6.4, grown, 1)).toBe(6.4);
  });
});
