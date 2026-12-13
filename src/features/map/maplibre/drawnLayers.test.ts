import { describe, expect, it } from 'vitest';
import {
  drawnLayers,
  type RasterOptions,
  toMaplibreTiles,
} from './drawnLayers.js';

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

describe('drawnLayers', () => {
  const options = {
    dpr: 1,
    effectiveDpr: 1,
    resolutionScale: null,
    featureScale: 1,
    pixelExact: false,
    canPreview: false,
    overlayZIndex: {},
  };

  it("draws a layer's detail right over its own tiles", () => {
    const def = {
      type: 'S',
      layer: 'base',
      technology: 'tile',
      url: 'https://esri/{z}/{y}/{x}',
      maxNativeZoom: 19,
      detail: {
        url: 'https://ortho/{z}/{x}/{y}.jpg?alpha',
        coverageUrl: 'https://ortho/coverage.bin',
        maxNativeZoom: 20,
        premiumFromZoom: 20,
      },
    };

    const layers = drawnLayers(
      [{ key: 'S', type: 'S', setup: {} }],
      { S: { origin: 'custom', def } } as unknown as Parameters<
        typeof drawnLayers
      >[1],
      options,
    );

    expect(layers.map((l) => l.id)).toEqual(['S', 'S/detail']);

    // Each through the coverage: the own tiles skipped where the detail has
    // them whole, the detail's where it has nothing.
    expect(layers[0]?.kind === 'raster' && layers[0].tiles[0]).toMatch(
      /^fmtile:\/\/\{z\}\/\{x\}\/\{y\}\?t=https%3A%2F%2Fesri.+&s=full/,
    );

    expect(layers[1]).toMatchObject({ maxzoom: 20 });

    expect(layers[1]?.kind === 'raster' && layers[1].tiles[0]).toMatch(
      /^fmtile:\/\/\{z\}\/\{x\}\/\{y\}\?t=https%3A%2F%2Fortho.+&s=none/,
    );
  });

  describe('servers without CORS', () => {
    const draw = (type: string, cors?: boolean) =>
      drawnLayers(
        [{ key: type, type, setup: {} }],
        {
          [type]: {
            origin: 'custom',
            def: {
              type,
              layer: 'base',
              technology: 'tile',
              url: 'https://tiles.example/{z}/{x}/{y}.png',
              ...(cors !== undefined && { cors }),
            },
          },
        } as unknown as Parameters<typeof drawnLayers>[1],
        options,
      );

    const params = (layers: ReturnType<typeof draw>) =>
      Object.fromEntries(
        new URLSearchParams(
          layers[0]?.kind === 'raster' ? layers[0].tiles[0]?.split('?')[1] : '',
        ),
      );

    it("go through the API's proxy if a catalog map's", () => {
      expect(params(draw('ABCDE', false))).toMatchObject({
        p: 'ABCDE',
        pa: '1',
        pr: '1',
      });

      // Not known to lack CORS: loaded natively.
      const unknown = draw('ABCDE');

      expect(unknown[0]?.kind === 'raster' && unknown[0].tiles[0]).toBe(
        'https://tiles.example/{z}/{x}/{y}.png',
      );
    });

    it('go through the proxy for a TMS catalog map too, rows from the north', () => {
      const [layer] = drawnLayers(
        [{ key: 'TMSAB', type: 'TMSAB', setup: {} }],
        {
          TMSAB: {
            origin: 'custom',
            def: {
              type: 'TMSAB',
              layer: 'base',
              technology: 'tile',
              url: 'https://tiles.example/{z}/{x}/{-y}.png',
              cors: false,
            },
          },
        } as unknown as Parameters<typeof drawnLayers>[1],
        options,
      );

      expect(layer?.kind === 'raster' && layer.scheme).toBe('xyz');

      expect(params([layer!] as ReturnType<typeof draw>)).toMatchObject({
        t: 'https://tiles.example/{z}/{x}/{-y}.png',
        pr: '1',
      });
    });

    it('are left out if anyone else’s', () => {
      expect(draw('mymap', false)).toEqual([]);
    });
  });

  describe('premium zooms', () => {
    const premiumDef = (url: string) => ({
      type: 'O',
      layer: 'base',
      technology: 'tile',
      url,
      maxNativeZoom: 20,
      premiumFromZoom: 19,
    });

    const draw = (url: string, extra: Partial<RasterOptions>) =>
      drawnLayers(
        [{ key: 'O', type: 'O', setup: {} }],
        {
          O: { origin: 'custom', def: premiumDef(url) },
        } as unknown as Parameters<typeof drawnLayers>[1],
        { ...options, ...extra },
      )[0];

    const params = (layer: ReturnType<typeof draw>) =>
      new URLSearchParams(
        layer?.kind === 'raster' ? layer.tiles[0]?.split('?')[1] : '',
      );

    it('are placeholders but for the teaser without premium', () => {
      const layer = draw('https://ortofoto.tiles.freemap.sk/{z}/{x}/{y}', {
        premiumOnlyText: 'Premium only',
      });

      expect(layer).toMatchObject({ maxzoom: 20 });

      expect(Object.fromEntries(params(layer))).toMatchObject({
        pz: '19',
        pt: 'Premium only',
      });
    });

    it('send the token with premium, to a server gating them only', () => {
      const gated = params(
        draw('https://ortofoto.tiles.freemap.sk/{z}/{x}/{y}', {
          premium: true,
        }),
      );

      expect(gated.get('pk')).toBe('1');

      expect(gated.has('pt')).toBe(false);

      const other = draw('https://elsewhere/{z}/{x}/{y}', { premium: true });

      expect(other?.kind === 'raster' && other.tiles[0]).toBe(
        'https://elsewhere/{z}/{x}/{y}',
      );
    });
  });
});
