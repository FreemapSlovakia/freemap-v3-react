import {
  type StyleSpecification,
  validateStyleMin,
} from '@maplibre/maplibre-gl-style-spec';
import { describe, expect, it } from 'vitest';
import { scaleSizes } from './scaleSizes.js';

type Layer = Parameters<typeof scaleSizes>[0];

const scaleLayer = (layer: Layer, scale: number) => {
  scaleSizes(layer, scale);

  const errors = validateStyleMin({
    version: 8,
    glyphs: 'https://g/{fontstack}/{range}.pbf',
    sources: { s: { type: 'vector', tiles: ['https://t/{z}/{x}/{y}'] } },
    layers: [{ id: 'l', source: 's', 'source-layer': 'x', ...layer }],
  } as StyleSpecification);

  expect(errors).toEqual([]);

  return layer;
};

const scaledWidth = (width: unknown) =>
  scaleLayer({ type: 'line', paint: { 'line-width': width } }, 2).paint?.[
    'line-width'
  ];

describe('scaleSizes', () => {
  it('scales a size however the style gives it', () => {
    expect(scaledWidth(3)).toBe(6);

    expect(
      scaledWidth(['interpolate', ['exponential', 1.5], ['zoom'], 5, 1, 10, 4]),
    ).toEqual(['interpolate', ['exponential', 1.5], ['zoom'], 5, 2, 10, 8]);

    expect(scaledWidth(['step', ['zoom'], 1, 10, ['get', 'w']])).toEqual([
      'step',
      ['zoom'],
      2,
      10,
      ['*', 2, ['coalesce', ['get', 'w'], 1]],
    ]);

    expect(scaledWidth(['match', ['get', 'class'], 'a', 1, 2])).toEqual([
      'match',
      ['get', 'class'],
      'a',
      2,
      4,
    ]);

    expect(
      scaledWidth({
        base: 1.4,
        stops: [
          [5, 1],
          [10, 4],
        ],
      }),
    ).toEqual({
      base: 1.4,
      stops: [
        [5, 2],
        [10, 8],
      ],
    });
  });

  it('keeps what a missing value falls back to', () => {
    const scaled = ['*', 2, ['coalesce', ['coalesce', ['get', 'w'], 6], 1]];

    expect(scaledWidth(['coalesce', ['get', 'w'], 6])).toEqual(scaled);

    expect(
      scaledWidth({ type: 'identity', property: 'w', default: 6 }),
    ).toEqual(scaled);

    // MapLibre's own default, scaled.
    expect(
      scaledWidth({ type: 'categorical', property: 'w', stops: [['a', 3]] }),
    ).toEqual({
      type: 'categorical',
      property: 'w',
      stops: [['a', 6]],
      default: 2,
    });
  });

  it('keeps a zoom curve outermost in a coalesce', () => {
    expect(
      scaledWidth([
        'coalesce',
        ['interpolate', ['linear'], ['zoom'], 5, 1, 10, 4],
        1,
      ]),
    ).toEqual([
      'coalesce',
      ['interpolate', ['linear'], ['zoom'], 5, 2, 10, 8],
      2,
    ]);
  });

  it('scales what MapLibre draws with by default', () => {
    expect(scaleLayer({ type: 'line' }, 2).paint).toEqual({ 'line-width': 2 });
  });

  it('leaves what follows another size, and takes lists', () => {
    const symbol = scaleLayer(
      {
        type: 'symbol',
        layout: {
          'text-size': 12,
          'text-offset': [0, 1],
          'icon-offset': [3, 3],
          'icon-text-fit-padding': [1, 2, 1, 2],
          'icon-padding': [
            'case',
            ['has', 'q'],
            ['literal', [2, 2]],
            ['literal', [1, 1]],
          ],
        },
        paint: { 'text-translate': [1, -2], 'text-color': '#000' },
      },
      2,
    );

    expect(symbol).toMatchObject({
      layout: {
        'text-size': 24,
        'icon-size': 2,
        'text-offset': [0, 1],
        'icon-offset': [3, 3],
        'icon-text-fit-padding': [2, 4, 2, 4],
        'icon-padding': [
          'case',
          ['has', 'q'],
          ['literal', [4, 4]],
          ['literal', [2, 2]],
        ],
      },
      paint: { 'text-translate': [2, -4], 'text-color': '#000' },
    });
  });

  it('stays at the least MapLibre takes', () => {
    expect(
      scaleLayer({ type: 'symbol', layout: { 'symbol-spacing': 1 } }, 0.5)
        .layout,
    ).toMatchObject({ 'symbol-spacing': 1 });
  });
});
