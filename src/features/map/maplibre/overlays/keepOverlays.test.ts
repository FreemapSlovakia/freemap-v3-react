import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { keepOverlays } from './keepOverlays.js';
import { SLOTS, slotLayers } from './slots.js';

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
  layers: [...layers, ...slotLayers],
});

const ids = (s: StyleSpecification) => s.layers.map((layer) => layer.id);

const slot = (id: string) => ({
  ...slotLayers.find((layer) => layer.id === id)!,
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
      slot(SLOTS.photos),
      slot(SLOTS.lines),
      slot(SLOTS.permanentLabels),
      slot(SLOTS.lowPoints),
      symbol('fm-objects/markers'),
      slot(SLOTS.points),
      symbol('fm-objects/labels'),
      slot(SLOTS.labels),
    ],
  };

  it('carries the overlays into a new style of the maps, each under its slot', () => {
    const out = keepOverlays(previous, style([raster('O')]));

    const bands = slotLayers
      .map((layer) => layer.id)
      .filter((id) => !(Object.values(SLOTS) as string[]).includes(id));

    expect(ids(out)).toEqual([
      'O',
      SLOTS.photos,
      ...bands,
      SLOTS.lines,
      SLOTS.permanentLabels,
      SLOTS.lowPoints,
      'fm-objects/markers',
      SLOTS.points,
      SLOTS.photoThumbnails,
      'fm-objects/labels',
      SLOTS.labels,
    ]);

    expect(Object.keys(out.sources).sort()).toEqual(['O', 'fm-objects']);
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
