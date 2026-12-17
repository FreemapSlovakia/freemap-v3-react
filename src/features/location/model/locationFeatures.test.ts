import type { Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { locationFeatures } from './locationFeatures.js';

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
