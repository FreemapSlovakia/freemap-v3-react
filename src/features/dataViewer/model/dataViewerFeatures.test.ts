import { describe, expect, it } from 'vitest';
import { dataViewerFeatures, parseFeatureId } from './dataViewerFeatures.js';
import type { LineEntry, PolygonEntry } from './renderEntries.js';

const style = {
  strokeColor: '#ff0000',
  strokeOpacity: 1,
  fillColor: '#ff0000',
  fillOpacity: 0.2,
  width: 4,
  dashArray: [8, 4],
  lineCap: 'butt' as const,
  lineJoin: 'round' as const,
};

const line: LineEntry = {
  featureIndex: 0,
  labelled: true,
  coords: [
    [18, 48],
    [18, 49],
  ],
  style: { ...style, type: 'line' },
};

const polygon: PolygonEntry = {
  featureIndex: 1,
  rings: [
    [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 0],
    ],
    [
      [1, 1],
      [2, 1],
      [2, 2],
      [1, 1],
    ],
  ],
  style,
  editable: true,
};

const options = {
  lines: [line],
  polygons: [polygon],
  points: [],
  labels: ['Ridge', 'Meadow'],
  labelModeOf: () => 'hover' as const,
  selectedIndex: undefined,
  selectedHole: undefined,
  colorized: new Set<number>(),
  levels: new Map<number, number>(),
  waypointLook: () => ({}),
};

describe('dataViewerFeatures', () => {
  it('draws a line in its style, dashes in widths, labelled at its middle', () => {
    const features = dataViewerFeatures(options).features;

    expect(features[0]?.properties).toMatchObject({
      id: '0',
      kind: 'line',
      color: '#ff0000',
      width: 4,
      dash: [expect.closeTo(2), expect.closeTo(1)],
      cap: 'butt',
    });

    const label = features.find((f) => f.properties.labelText === 'Ridge');

    expect(label?.geometry).toMatchObject({ type: 'Point' });
  });

  it('gives a hole an outline of its own, ringed when it is the selection', () => {
    const holes = (selectedHole?: number) =>
      dataViewerFeatures({ ...options, selectedIndex: 1, selectedHole })
        .features.filter((f) => f.properties.id === '1:1')
        .map((f) => (f.properties as { kind?: string }).kind);

    expect(holes()).toEqual(['hole']);

    expect(holes(1)).toEqual(['halo']);
  });

  it('reads a hole back from its id', () => {
    expect(parseFeatureId('1:1')).toEqual({ featureIndex: 1, part: 1 });

    expect(parseFeatureId('3')).toEqual({ featureIndex: 3 });
  });
});
