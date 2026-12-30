import type { Map as RawMap } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { pickTop, placeOnLine, positionOf } from './overlayInteraction.js';

const hit = (id: string, type: string) => ({ layer: { id, type } });

describe('pickTop', () => {
  it('takes the topmost', () => {
    const marker = hit('marker', 'symbol');

    expect(pickTop([marker, hit('line', 'line')])).toBe(marker);
  });

  it('takes a line under an area over the area', () => {
    const line = hit('route', 'line');

    expect(pickTop([hit('town', 'fill'), line])).toBe(line);
  });

  it('takes the topmost area where there is nothing else', () => {
    const town = hit('town', 'fill');

    expect(pickTop([town, hit('polygon', 'fill')])).toBe(town);

    expect(pickTop([])).toBeUndefined();
  });
});

describe('positionOf', () => {
  const point = (...coordinates: number[]) => ({
    type: 'Feature',
    properties: { id: '0' },
    geometry: { type: 'Point' as const, coordinates },
  });

  it('is the marker’s hit, of those sharing the id, from the data', () => {
    const map = {
      getSource: () => ({
        serialize: () => ({
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: [point(17.123456, 48.1), point(21.234567, 48.7)],
          },
        }),
      }),
    } as unknown as RawMap;

    const { geometry } = point(21.23, 48.7);

    expect(positionOf(map, { source: 's', geometry }, '0')).toEqual({
      lat: 48.7,
      lon: 21.234567,
    });
  });
});

describe('placeOnLine', () => {
  it('is the nearest place on the lines and outlines with the id', () => {
    const shape = (id: string, geometry: object) => ({
      type: 'Feature',
      properties: { id },
      geometry,
    });

    // A hundred pixels to a degree.
    const map = {
      project: ([x, y]: [number, number]) => ({ x: x * 100, y: y * 100 }),
      unproject: ([x, y]: [number, number]) => ({ lng: x / 100, lat: y / 100 }),
      getSource: () => ({
        serialize: () => ({
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: [
              shape('0', {
                type: 'LineString',
                coordinates: [
                  [0, 0],
                  [2, 0],
                ],
              }),
              shape('1', {
                type: 'Polygon',
                coordinates: [
                  [
                    [0, 1],
                    [2, 1],
                    [2, 3],
                    [0, 1],
                  ],
                ],
              }),
            ],
          },
        }),
      }),
    } as unknown as RawMap;

    const at = (id: string, x: number, y: number, reach = Infinity) =>
      placeOnLine(map, { source: 's' }, id, { x, y }, reach);

    expect(at('0', 100, 90)).toEqual({ lat: 0, lon: 1 });

    expect(at('1', 100, 90)?.lat).toBeCloseTo(1, 9);

    expect(at('2', 100, 90)).toBeUndefined();

    // Too far from the outline, inside the area.
    expect(at('1', 160, 120, 8)).toBeUndefined();

    // Near a corner, the corner itself.
    expect(at('1', 194, 104, 8)).toEqual({ lat: 1, lon: 2 });

    expect(at('1', 180, 104, 8)?.lon).toBeCloseTo(1.8, 9);
  });
});
