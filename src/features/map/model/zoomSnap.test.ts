import type { StoredCustomLayerDef } from '@shared/mapDefinitions.js';
import { describe, expect, it } from 'vitest';
import { drawsRaster, effectiveZoomSnap, gestureZoomSnap } from './zoomSnap.js';

const state = (
  layers: string[],
  extra: {
    presets?: { id: string; name: string; layers: { type: string }[] }[];
    customLayers?: unknown[];
  } = {},
) =>
  ({
    layers,
    presets: extra.presets ?? [],
    linkPresets: [],
    customLayers: (extra.customLayers ?? []) as StoredCustomLayerDef[],
    cachedMaps: [],
  }) as unknown as Parameters<typeof drawsRaster>[0];

describe('drawsRaster', () => {
  it('is true for a tile map, false for vector maps alone', () => {
    expect(drawsRaster(state(['X']))).toBe(true);
    expect(drawsRaster(state(['VO']))).toBe(false);
    expect(drawsRaster(state(['VO', 'l2']))).toBe(false);
  });

  it('counts an overlay too', () => {
    expect(drawsRaster(state(['VO', 'xh']))).toBe(true);
  });

  it('takes features drawn over a map, photos too, for no raster', () => {
    expect(drawsRaster(state(['VO', 'I', 'w', 'n']))).toBe(false);
  });

  it("looks into a preset's layers", () => {
    const presets = [{ id: 'p', name: 'P', layers: [{ type: 'X' }] }];

    expect(drawsRaster(state(['VO', '@p'], { presets }))).toBe(true);
  });

  it("follows a custom map's technology and a named map's source", () => {
    const customLayers = [
      { type: '.v1', technology: 'maplibre', layer: 'base', url: 'u' },
      { type: '.n1', layer: 'base', source: 'VO' },
    ];

    expect(drawsRaster(state(['.v1'], { customLayers }))).toBe(false);
    expect(drawsRaster(state(['.n1'], { customLayers }))).toBe(false);
  });

  it('takes nothing drawn for no raster', () => {
    expect(drawsRaster(state([]))).toBe(false);
  });
});

describe('effectiveZoomSnap', () => {
  const at = (zoom: number, globe: boolean, layers = ['X']) =>
    effectiveZoomSnap({
      ...state(layers),
      zoomSnap: 1,
      pitch: 0,
      globe,
      zoom,
    });

  it('lifts the step on the globe until it is drawn flat', () => {
    expect(at(10.9, true)).toBe(0);
    expect(at(10.98, true)).toBe(1);
    expect(at(11, true)).toBe(1);
    expect(at(5, false)).toBe(1);
  });

  it('keeps vector maps free on the globe too', () => {
    expect(at(15, true, ['VO'])).toBe(0);
  });

  it('keeps the step for a gesture on the globe', () => {
    const map = { ...state(['X']), zoomSnap: 1, pitch: 0 };

    expect(gestureZoomSnap(map)).toBe(1);
    expect(gestureZoomSnap({ ...map, pitch: 30 })).toBe(0);
  });
});
