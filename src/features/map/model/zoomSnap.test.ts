import type { StoredCustomLayerDef } from '@shared/mapDefinitions.js';
import { describe, expect, it } from 'vitest';
import { drawsRaster } from './zoomSnap.js';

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
