import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { keepOverlays } from './keepOverlays.js';
import { bandSlot, bandSlots, SLOTS, topSlots } from './slots.js';

const slotLayers = () => [
  ...bandSlots(['route', 'data']),
  ...topSlots(['route', 'data']),
];

const raster = (id: string): LayerSpecification => ({
  id,
  type: 'raster',
  source: id,
});

const symbol = (id: string): LayerSpecification => ({
  id,
  type: 'symbol',
  source: 'fm-objects',
});

const style = (layers: LayerSpecification[]): StyleSpecification => ({
  version: 8,
  sources: Object.fromEntries(
    layers
      .filter((layer) => layer.type === 'raster')
      .map((layer) => [
        layer.id,
        { type: 'raster', tiles: [`https://${layer.id}/{z}/{x}/{y}`] },
      ]),
  ),
  layers: [...layers, ...slotLayers()],
});

const ids = (s: StyleSpecification) => s.layers.map((layer) => layer.id);

const slot = (id: string) => ({
  ...slotLayers().find((layer) => layer.id === id)!,
});

describe('keepOverlays', () => {
  const previous: StyleSpecification = {
    ...style([raster('X')]),
    sources: {
      ...style([raster('X')]).sources,
      'fm-objects': {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      raster('X'),
      slot(SLOTS.lines),
      slot(SLOTS.permanentLabels),
      symbol('fm-objects/markers'),
      slot(SLOTS.points),
      symbol('fm-objects/labels'),
      slot(SLOTS.labels),
    ],
  };

  it('carries the overlays into a new style of the maps, each under its slot', () => {
    const out = keepOverlays(previous, style([raster('O')]));

    const slots = slotLayers().map((layer) => layer.id);

    const under = (slot: string, id: string) =>
      slots.splice(slots.indexOf(slot), 0, id);

    under(SLOTS.points, 'fm-objects/markers');

    under(SLOTS.labels, 'fm-objects/labels');

    expect(ids(out)).toEqual(['O', ...slots]);

    expect(Object.keys(out.sources).sort()).toEqual(['O', 'fm-objects']);
  });

  it('takes the overlays along as their slots change places', () => {
    const line = (id: string): LayerSpecification => ({
      id,
      type: 'line',
      source: 'fm-objects',
    });

    const under = (slot: string, id: string, layers: LayerSpecification[]) =>
      layers.flatMap((l) => (l.id === slot ? [line(id), l] : [l]));

    const route = bandSlot('route', 'lines');

    const data = bandSlot('data', 'lines');

    const out = keepOverlays(
      {
        ...previous,
        layers: under(route, 'fm-r', under(data, 'fm-d', slotLayers())),
      },
      {
        ...style([]),
        // The data under a map now.
        layers: [
          ...bandSlots(['data']),
          raster('X'),
          ...bandSlots(['route']),
          ...topSlots(['data', 'route']),
        ],
      },
    );

    expect(
      ids(out).filter((id) => ['fm-r', 'fm-d', 'X', route, data].includes(id)),
    ).toEqual(['fm-d', data, 'X', 'fm-r', route]);
  });

  it('drops the maps the new style leaves out', () => {
    expect(ids(keepOverlays(previous, style([raster('O')])))).not.toContain(
      'X',
    );
  });

  it('takes the new style as it is without an old one', () => {
    const next = style([raster('O')]);

    expect(keepOverlays(undefined, next)).toBe(next);
  });
});
