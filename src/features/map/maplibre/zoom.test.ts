import { describe, expect, it } from 'vitest';
import { snapGestureZoom } from './zoom.js';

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
