import { describe, expect, it } from 'vitest';
import { wholeFeatureScale } from './tileScale.js';
import {
  drawnRasterScale,
  pixelExactScale,
  snapZoom,
  tileDensity,
  zoomGridOffset,
} from './zoomGrid.js';

describe('pixelExactScale', () => {
  it('picks the whole density fewer zoom levels away', () => {
    expect(pixelExactScale(0.8)).toBe(1);
    expect(pixelExactScale(1)).toBe(1);
    expect(pixelExactScale(1.25)).toBe(1);
    expect(pixelExactScale(1.45)).toBe(2);
    expect(pixelExactScale(1.75)).toBe(2);
    expect(pixelExactScale(2.5)).toBe(3);
  });
});

describe('zoomGridOffset', () => {
  it('shows a tile pixel on one device pixel', () => {
    expect(2 ** zoomGridOffset(true, 1, 1.75) * 1.75).toBeCloseTo(2);
    expect(2 ** zoomGridOffset(true, 1, 1.25) * 1.25).toBeCloseTo(1);
  });

  it('is zero when off or on a whole density', () => {
    expect(zoomGridOffset(false, 1, 1.75)).toBe(0);
    expect(zoomGridOffset(true, 1, 2)).toBe(0);
  });

  it('gives up past half a level', () => {
    expect(zoomGridOffset(true, 1, 0.6)).toBe(0);
  });

  it('makes up the feature scale left by the whole tile zoom', () => {
    for (let scale = 0.5; scale < 4.05; scale += 0.1) {
      const offset = zoomGridOffset(false, scale, 2);

      expect(Math.abs(offset)).toBeLessThan(0.5);
      expect(2 ** offset * wholeFeatureScale(scale)).toBeCloseTo(scale);
    }
  });

  it('leaves the feature scale whole when pixel-exact', () => {
    expect(zoomGridOffset(true, 1.3, 2)).toBe(0);
  });
});

describe('drawnRasterScale', () => {
  it('is the feature scale without pixel-exact', () => {
    expect(drawnRasterScale(false, 1.4, 1.75)).toBeCloseTo(1.4);
  });

  it('counts with the density pixel-exact draws at', () => {
    expect(drawnRasterScale(true, 2, 1.75)).toBeCloseTo(2.286, 3);
    expect(drawnRasterScale(true, 1, 1.25)).toBeCloseTo(0.8);
    expect(drawnRasterScale(true, 1.4, 2)).toBe(1);
  });
});

describe('tileDensity', () => {
  it('fetches a whole density when pixel-exact applies', () => {
    expect(tileDensity(true, 1.75)).toBe(2);
  });

  it('keeps the density of the screen otherwise', () => {
    expect(tileDensity(false, 1.75)).toBe(1.75);
    expect(tileDensity(true, 0.6)).toBe(0.6);
  });
});

describe('snapZoom', () => {
  it('snaps onto the nearest step', () => {
    expect(snapZoom(13.4, 1)).toBe(13);
    expect(snapZoom(13.6, 1)).toBe(14);
    expect(snapZoom(13.3, 0.5)).toBe(13.5);
  });

  it('leaves a zoom alone with no grid', () => {
    expect(snapZoom(13.37, 0)).toBe(13.37);
  });
});
