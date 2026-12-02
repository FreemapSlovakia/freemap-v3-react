import { fromWire } from '@features/dataViewer/drawingWire.js';
import type { Feature, MultiPolygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import { featuresToLines } from './convertToDrawingProcessor.js';

const square = (x: number, y: number, size: number) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
];

const zone: Feature<MultiPolygon> = {
  type: 'Feature',
  properties: { name: 'B5', Označenie: 'B5' },
  geometry: {
    type: 'MultiPolygon',
    coordinates: [
      [square(19, 49, 1), square(19.2, 49.2, 0.1)],
      [square(21, 49, 1)],
      [square(23, 49, 1), square(23.1, 49.1, 0.1), square(23.5, 49.5, 0.1)],
    ],
  },
};

describe('featuresToLines', () => {
  it('draws a multi-polygon as one feature, its holes in their members', () => {
    const lines = featuresToLines([zone], {}, false);

    const features = fromWire(
      lines.map((line) => ({ kind: 'line' as const, line })),
    );

    expect(features).toHaveLength(1);

    expect(features[0]!.geometry).toEqual(zone.geometry);

    expect(features[0]!.properties?.['name']).toBe('B5');
  });
});
