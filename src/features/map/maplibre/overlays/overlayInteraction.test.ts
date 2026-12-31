import type { Geometry } from 'geojson';
import type { Map as RawMap } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type { SnapLines } from '../../mapController.js';
import {
  lineNearAt,
  pickTop,
  placeOnLine,
  positionOf,
  snapAt,
} from './overlayInteraction.js';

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

    // Off it, farther than a side would be reached.
    expect(at('1', 206, 93, 8)).toEqual({ lat: 1, lon: 2 });

    expect(at('1', 150, 91, 8)).toBeUndefined();

    expect(at('1', 180, 104, 8)?.lon).toBeCloseTo(1.8, 9);
  });
});

describe('snapAt', () => {
  const feature = (id: string, geometry: Geometry, type: string) => ({
    type: 'Feature',
    source: 's',
    layer: { id: 'l', type },
    properties: { id },
    geometry,
  });

  const road = feature(
    'road',
    {
      type: 'LineString',
      coordinates: [
        [0, 0],
        [2, 0],
      ],
    },
    'line',
  );

  const wall = feature(
    'wall',
    {
      type: 'LineString',
      coordinates: [
        [1.05, 0.05],
        [1.05, 2],
      ],
    },
    'line',
  );

  const pin = feature(
    'pin',
    { type: 'Point', coordinates: [0.5, 0.05] },
    'symbol',
  );

  const all = [road, wall, pin];

  // A hundred pixels to a degree; all of it is by the pointer.
  const map = {
    getLayer: () => ({}),
    queryRenderedFeatures: () => all,
    project: ([x, y]: [number, number]) => ({ x: x * 100, y: y * 100 }),
    unproject: ([x, y]: [number, number]) => ({ lng: x / 100, lat: y / 100 }),
    getSource: () => ({
      serialize: () => ({
        type: 'geojson',
        data: { type: 'FeatureCollection', features: all },
      }),
    }),
  } as unknown as RawMap;

  const at = (x: number, y: number, skipped?: string, own?: SnapLines) =>
    snapAt(map, { x, y }, ({ id }) => id === skipped, own, ['l']);

  it('takes the nearest line, but a vertex or a marker near over it', () => {
    expect(at(150, 5)?.lat).toBe(0);

    expect(at(150, 5)?.lon).toBeCloseTo(1.5, 9);

    expect(at(103, 1)).toEqual({ lat: 0.05, lon: 1.05 });

    expect(at(50, 1)).toEqual({ lat: 0.05, lon: 0.5 });
  });

  it('takes none far off or skipped', () => {
    expect(at(150, 9)).toBeUndefined();

    expect(at(150, 5, 'road')).toBeUndefined();
  });

  it('takes the given lines too, the nearest of all', () => {
    const own = (lat: number) => ({
      lines: [
        [
          [0, lat],
          [2, lat],
        ],
      ],
      width: 4,
    });

    expect(at(150, 5, undefined, own(0.06))?.lat).toBeCloseTo(0.06, 9);

    expect(at(150, 2, undefined, own(0.06))?.lat).toBe(0);
  });

  it('takes a lone vertex', () => {
    const own = { lines: [[[1.5, 0.15]]], width: 4 };

    expect(at(150, 12, undefined, own)).toEqual({ lat: 0.15, lon: 1.5 });
  });

  it('stays on the world copy of the point', () => {
    expect(at(36_150, 5)?.lon).toBeCloseTo(361.5, 9);
  });
});

describe('lineNearAt by vertices', () => {
  const overlay = (features: object[]) =>
    ({
      getLayer: () => ({}),
      queryRenderedFeatures: () => features,
      project: ([x, y]: [number, number]) => ({ x: x * 100, y: y * 100 }),
      unproject: ([x, y]: [number, number]) => ({ lng: x / 100, lat: y / 100 }),
      getSource: () => ({
        serialize: () => ({
          type: 'geojson',
          data: { type: 'FeatureCollection', features },
        }),
      }),
    }) as unknown as RawMap;

  const dense = (coordinates: number[][]) => ({
    type: 'Feature',
    source: 's',
    layer: { id: 'l', type: 'line' },
    properties: { id: '0' },
    geometry: { type: 'LineString', coordinates },
  });

  it("goes to a dense line's end, not the vertex by it", () => {
    const line = dense([
      [0, 0],
      [1.92, 0],
      [1.96, 0],
      [2, 0],
    ]);

    const map = overlay([line]);

    expect(lineNearAt(map, { x: 196, y: 0 }, new Set(['l']))?.at).toEqual({
      lat: 0,
      lon: 2,
    });
  });

  it('prefers no vertex of a ring, which closes in one', () => {
    const ring = dense([
      [0, 0],
      [0.05, 0],
      [2, 0],
      [2, 2],
      [0, 0],
    ]);

    expect(
      lineNearAt(overlay([ring]), { x: 5, y: 0 }, new Set(['l']))?.at,
    ).toEqual({ lat: 0, lon: 0.05 });
  });
});

describe('lineNearAt', () => {
  it('reaches the nearest line past its end', () => {
    const line = {
      type: 'Feature',
      source: 's',
      layer: { id: 'l', type: 'line' },
      properties: { id: '0' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [2, 0],
        ],
      },
    };

    // On top, its end a little farther.
    const other = {
      ...line,
      properties: { id: '1' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [2.18, 0],
          [4, 0],
        ],
      },
    };

    const layers = new Set(['l']);

    const map = {
      getLayer: () => ({}),
      queryRenderedFeatures: () => [other, line],
      project: ([x, y]: [number, number]) => ({ x: x * 100, y: y * 100 }),
      unproject: ([x, y]: [number, number]) => ({ lng: x / 100, lat: y / 100 }),
      getSource: () => ({
        serialize: () => ({
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [other, line] },
        }),
      }),
    } as unknown as RawMap;

    expect(lineNearAt(map, { x: 208, y: 0 }, layers)).toEqual({
      source: 's',
      id: '0',
      at: { lat: 0, lon: 2 },
      onLine: true,
    });

    expect(lineNearAt(map, { x: 190, y: 12 }, layers)).toBeUndefined();
  });
});
