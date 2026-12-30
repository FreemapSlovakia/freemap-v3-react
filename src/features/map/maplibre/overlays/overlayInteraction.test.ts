import type { Map as RawMap } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { pickTop, positionOf } from './overlayInteraction.js';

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
