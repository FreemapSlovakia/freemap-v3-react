import { PATH_DETAILS_PROP } from '@shared/colorizers/colorize.js';
import { distance } from '@turf/distance';
import type { Feature, LineString, Point, Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import {
  mirroring,
  rotationScaling,
  shiftByDistance,
  transformFeature,
  translation,
} from './transformFeature.js';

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

const point = (coordinates: number[]): Feature<Point> => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Point', coordinates },
});

const at = (feature: Feature) => (feature.geometry as Point).coordinates;

describe('transformFeature', () => {
  it('moves every vertex by the shift that took one point to another', () => {
    const moved = transformFeature(line, translation([17, 48], [17.5, 48.2]))
      .geometry as LineString;

    expect(moved.coordinates[0]![0]).toBeCloseTo(17.5, 9);
    expect(moved.coordinates[0]![1]).toBeCloseTo(48.2, 9);
    expect(moved.coordinates[1]![0]).toBeCloseTo(17.51, 9);
  });

  it('drops elevation but keeps the channels', () => {
    const moved = transformFeature(line, [1, 0, 0, 1, 10, 10]);

    expect(
      (moved.geometry as LineString).coordinates.every((p) => p.length === 2),
    ).toBe(true);

    expect(moved.properties).toEqual(line.properties);
  });

  it('drops path details', () => {
    const moved = transformFeature(
      {
        ...line,
        properties: { ...line.properties, [PATH_DETAILS_PROP]: [[]] },
      },
      [1, 0, 0, 1, 10, 10],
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

    const moved = transformFeature(polygon, translation([0, 0], [1, 0]))
      .geometry as Polygon;

    expect(moved.coordinates[1]![0]![0]).toBeCloseTo(1.2, 9);
  });
});

describe('rotationScaling', () => {
  it('turns clockwise as seen on the map', () => {
    // North of the pivot, a quarter turn clockwise lands east of it.
    const turned = at(
      transformFeature(point([0, 1]), rotationScaling([0, 0], 90, 1)),
    );

    // Mercator stretches latitude a little even at 1°.
    expect(turned[0]).toBeCloseTo(1, 3);
    expect(turned[1]).toBeCloseTo(0, 6);
  });

  it('resizes about the pivot', () => {
    const grown = at(
      transformFeature(point([1, 0]), rotationScaling([0, 0], 0, 2)),
    );

    expect(grown[0]).toBeCloseTo(2, 6);
    expect(grown[1]).toBeCloseTo(0, 6);
  });
});

describe('mirroring', () => {
  it('flips left to right about the pivot', () => {
    const flipped = at(
      transformFeature(point([17.3, 48.2]), mirroring([17, 48])),
    );

    expect(flipped[0]).toBeCloseTo(16.7, 9);
    expect(flipped[1]).toBeCloseTo(48.2, 9);
  });

  it('keeps a ring wound the way it was', () => {
    const ring = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ];

    // Twice the signed area: positive counter-clockwise.
    const winding = (r: number[][]) =>
      r
        .slice(1)
        .reduce(
          (sum, p, i) => sum + (r[i]![0]! * p[1]! - p[0]! * r[i]![1]!),
          0,
        );

    const mirrored = transformFeature(
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [ring] },
      },
      mirroring([0.5, 0.5]),
    ).geometry as Polygon;

    expect(Math.sign(winding(mirrored.coordinates[0]!))).toBe(
      Math.sign(winding(ring)),
    );
  });
});

describe('shiftByDistance', () => {
  it('moves the centre by the distance', () => {
    const before = [17.005, 48.005];

    const after = at(
      transformFeature(point(before), shiftByDistance(line, 1000, 90)!),
    );

    expect(distance(before, after, { units: 'meters' })).toBeCloseTo(1000, 0);
  });
});
