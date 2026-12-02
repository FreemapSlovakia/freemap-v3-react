import { PATH_DETAILS_PROP } from '@shared/colorizers/colorize.js';
import { distance } from '@turf/distance';
import type { Feature, LineString, Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import {
  mercatorOffset,
  offsetByDistance,
  translateFeature,
} from './translateFeature.js';

const line: Feature<LineString> = {
  type: 'Feature',
  properties: { coordinateProperties: { heart: [100, 110] } },
  geometry: {
    type: 'LineString',
    coordinates: [
      [17, 48, 200],
      [17.01, 48.01, 210],
    ],
  },
};

describe('translateFeature', () => {
  it('moves every vertex by the offset that took one point to another', () => {
    const moved = translateFeature(line, mercatorOffset([17, 48], [17.5, 48.2]))
      .geometry as LineString;

    expect(moved.coordinates[0]![0]).toBeCloseTo(17.5, 9);
    expect(moved.coordinates[0]![1]).toBeCloseTo(48.2, 9);
    expect(moved.coordinates[1]![0]).toBeCloseTo(17.51, 9);
  });

  it('drops elevation but keeps the channels', () => {
    const moved = translateFeature(line, { x: 10, y: 10 });

    expect(
      (moved.geometry as LineString).coordinates.every((p) => p.length === 2),
    ).toBe(true);

    expect(moved.properties).toEqual(line.properties);
  });

  it('drops path details', () => {
    const moved = translateFeature(
      {
        ...line,
        properties: { ...line.properties, [PATH_DETAILS_PROP]: [[]] },
      },
      { x: 10, y: 10 },
    );

    expect(moved.properties).toEqual(line.properties);
  });

  it('moves a polygon with its holes', () => {
    const polygon: Feature<Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
          [
            [0.2, 0.2],
            [0.3, 0.2],
            [0.3, 0.3],
            [0.2, 0.2],
          ],
        ],
      },
    };

    const moved = translateFeature(polygon, mercatorOffset([0, 0], [1, 0]))
      .geometry as Polygon;

    expect(moved.coordinates[1]![0]![0]).toBeCloseTo(1.2, 9);
  });
});

describe('offsetByDistance', () => {
  it('moves the centre by the distance', () => {
    const offset = offsetByDistance(line, 1000, 90)!;

    const before = [17.005, 48.005];

    const after = (
      translateFeature(
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: before },
        },
        offset,
      ).geometry as { coordinates: number[] }
    ).coordinates;

    expect(distance(before, after, { units: 'meters' })).toBeCloseTo(1000, 0);
  });
});
