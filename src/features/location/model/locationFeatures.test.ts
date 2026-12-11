import { distance } from '@turf/distance';
import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { circlePolygon, locationFeatures } from './locationFeatures.js';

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

describe('locationFeatures', () => {
  it('gives the accuracy circle and the position, by kind', () => {
    const { features } = locationFeatures({
      lat: 48.9,
      lon: 19.6,
      accuracy: 30,
    });

    expect(features.map((f) => f.properties.kind)).toEqual([
      'accuracy',
      'position',
    ]);

    expect((features[0]!.geometry as Polygon).type).toBe('Polygon');

    expect(features[1]!.geometry).toEqual({
      type: 'Point',
      coordinates: [19.6, 48.9],
    });
  });
});
