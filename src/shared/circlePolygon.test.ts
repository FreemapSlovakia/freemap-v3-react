import { distance } from '@turf/distance';
import { describe, expect, it } from 'vitest';
import { circlePolygon } from './circlePolygon.js';

describe('circlePolygon', () => {
  it('rings the center at the radius, closed', () => {
    const { coordinates } = circlePolygon({ lat: 48.9, lon: 19.6 }, 250);

    const ring = coordinates[0]!;

    expect(ring.at(-1)).toEqual(ring[0]);

    for (const vertex of ring) {
      expect(distance([19.6, 48.9], vertex, { units: 'meters' })).toBeCloseTo(
        250,
        0,
      );
    }
  });
});
