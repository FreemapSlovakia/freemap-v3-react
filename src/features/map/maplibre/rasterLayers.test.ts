import { describe, expect, it } from 'vitest';
import { toMaplibreTiles } from './rasterLayers.js';

describe('toMaplibreTiles', () => {
  it('expands `{s}` into one URL per host', () => {
    expect(
      toMaplibreTiles('https://{s}.t/{z}/{x}/{y}.png', 'ab', 1, 1).tiles,
    ).toEqual(['https://a.t/{z}/{x}/{y}.png', 'https://b.t/{z}/{x}/{y}.png']);
  });

  it('appends the picked `@Nx` variant', () => {
    expect(toMaplibreTiles('https://t/{z}/{x}/{y}', undefined, 2, 2)).toEqual({
      tiles: ['https://t/{z}/{x}/{y}@2x'],
      tms: false,
    });
  });

  it("takes Leaflet's `{-y}` as a TMS row", () => {
    expect(
      toMaplibreTiles('https://t/{z}/{x}/{-y}.png', undefined, 1, 1),
    ).toEqual({ tiles: ['https://t/{z}/{x}/{y}.png'], tms: true });
  });

  it("fills Leaflet's `{r}` by density", () => {
    expect(
      toMaplibreTiles('https://t/{z}/{x}/{y}{r}.png', undefined, 1, 2).tiles,
    ).toEqual(['https://t/{z}/{x}/{y}@2x.png']);

    expect(
      toMaplibreTiles('https://t/{z}/{x}/{y}{r}.png', undefined, 1, 1).tiles,
    ).toEqual(['https://t/{z}/{x}/{y}.png']);
  });

  it('spells `{bbox}` as MapLibre does', () => {
    expect(
      toMaplibreTiles('https://w/?bbox={bbox}', undefined, 1, 1).tiles,
    ).toEqual(['https://w/?bbox={bbox-epsg-3857}']);
  });
});
