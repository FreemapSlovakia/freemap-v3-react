import type { Feature } from 'geojson';
import { expect, it } from 'vitest';
import { storedLinesOf } from './dataViewerFeatures.js';

it("gives a feature's lines, of a hole its own outline", () => {
  const outer = [
    [0, 0],
    [9, 0],
    [9, 9],
    [0, 0],
  ];

  const hole = [
    [5, 2],
    [6, 2],
    [6, 3],
    [5, 2],
  ];

  const features: Feature[] = [
    {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [outer, hole] },
    },
  ];

  expect(storedLinesOf(features, '0')).toEqual([outer, hole]);

  expect(storedLinesOf(features, '0:1')).toEqual([hole]);

  expect(storedLinesOf(features, '1')).toEqual([]);
});
