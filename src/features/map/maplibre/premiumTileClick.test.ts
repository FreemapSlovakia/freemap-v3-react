import type { TileCover } from '@shared/tileCoverage.js';
import { describe, expect, it } from 'vitest';
import type { RasterLayerSpec } from './drawnLayers.js';
import { isPremiumTileAt } from './premiumTileClick.js';

const layer: RasterLayerSpec = {
  kind: 'raster',
  id: 'X',
  tiles: [],
  tileSize: 256,
  minZoom: 0,
  maxzoom: 20,
  opacity: 1,
  locked: { fromZoom: 2, coverageUrl: 'c' },
};

// The middle of tile x/y at zoom 2.
const at = (x: number, y: number) => ({
  lon: (x + 0.5) * 90 - 180,
  lat:
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / 4))) * 180) / Math.PI,
});

const check = (
  keys: string[] | undefined,
  point: ReturnType<typeof at>,
  cover: TileCover = 'full',
) => isPremiumTileAt([layer], () => keys, new Map([['c', () => cover]]), point);

describe('isPremiumTileAt', () => {
  it('finds all but the teaser quarter', () => {
    expect(check(['/2/1/1', '/2/2/1'], at(1, 1))).toBe(true);

    expect(check(['/2/1/1', '/2/2/1'], at(2, 1))).toBe(false);
  });

  it('finds none where a coarser tile or nothing is drawn', () => {
    expect(check(['/1/0/0', '/2/1/1'], at(0, 1))).toBe(false);

    expect(check(undefined, at(1, 1))).toBe(false);
  });

  it('finds none where a detail has no data', () => {
    expect(check(['/2/1/1'], at(1, 1), 'none')).toBe(false);
  });
});
