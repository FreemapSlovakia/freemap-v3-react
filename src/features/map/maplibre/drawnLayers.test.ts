import { describe, expect, it } from 'vitest';
import { wholeFeatureScale } from '../tileScale.js';
import { zoomGridOffset } from '../zoomGrid.js';
import {
  drawnLayers,
  type RasterOptions,
  tileTemplates,
} from './drawnLayers.js';
import { toMaplibreZoom } from './zoom.js';

describe('tileTemplates', () => {
  it('expands `{s}` into one URL per host', () => {
    expect(tileTemplates('https://{s}.t/{z}/{x}/{y}.png', 'ab', 1, 1)).toEqual([
      'https://a.t/{z}/{x}/{y}.png',
      'https://b.t/{z}/{x}/{y}.png',
    ]);
  });

  it('appends the picked `@Nx` variant', () => {
    expect(tileTemplates('https://t/{z}/{x}/{y}', undefined, 2, 2)).toEqual([
      'https://t/{z}/{x}/{y}@2x',
    ]);
  });

  it('fills `{r}` and `{ratio}` by density', () => {
    expect(
      tileTemplates('https://t/{z}/{x}/{y}{r}.png', undefined, 1, 2),
    ).toEqual(['https://t/{z}/{x}/{y}@2x.png']);

    expect(
      tileTemplates('https://t/{z}/{x}/{y}{ratio}.png', undefined, 1, 1),
    ).toEqual(['https://t/{z}/{x}/{y}.png']);
  });

  it('leaves `{-y}` and `{bbox}` to the protocol', () => {
    expect(
      tileTemplates('https://w/{-y}?bbox={bbox}', undefined, 1, 1),
    ).toEqual(['https://w/{-y}?bbox={bbox}']);
  });
});

describe('drawnLayers', () => {
  const options = {
    dpr: 1,
    effectiveDpr: 1,
    featureScale: 1,
    pixelExact: false,
    canPreview: false,
    overlayZIndex: {},
  };

  it.each([1, 1.2, 1.4, 1.5, 1.9, 2.5])(
    'keeps the tile zoom to the zoom shown at feature size %d',
    (featureScale) => {
      const def = {
        type: 'X',
        layer: 'base',
        technology: 'tile',
        url: 'https://x/{z}/{x}/{y}',
      };

      const [layer] = drawnLayers(
        [{ key: 'X', type: 'X', setup: {} }],
        { X: { origin: 'custom', def } } as unknown as Parameters<
          typeof drawnLayers
        >[1],
        { ...options, featureScale },
      );

      const tileSize = layer?.kind === 'raster' ? layer.tileSize : NaN;

      for (const zoom of [13, 13.25, 13.5, 13.75, 14]) {
        const mapZoom = toMaplibreZoom(
          zoom,
          zoomGridOffset(false, featureScale),
        );

        // As MapLibre rounds it.
        expect(Math.round(mapZoom + Math.log2(512 / tileSize))).toBe(
          Math.round(zoom) - Math.log2(wholeFeatureScale(featureScale)),
        );
      }
    },
  );

  it.each([1, 1.4, 1.5, 3, 4])(
    'stops zooming out at the lowest tiles at %s×',
    (featureScale) => {
      const def = {
        type: 'X',
        layer: 'base',
        technology: 'tile',
        url: 'https://x/{z}/{x}/{y}',
        minZoom: 5,
      };

      const [layer] = drawnLayers(
        [{ key: 'X', type: 'X', setup: {} }],
        { X: { origin: 'custom', def } } as unknown as Parameters<
          typeof drawnLayers
        >[1],
        { ...options, featureScale },
      );

      if (layer?.kind !== 'raster') {
        throw new Error('no raster layer');
      }

      expect(layer.minTileZoom).toBe(5);

      const mapZoom = toMaplibreZoom(
        layer.minZoom!,
        zoomGridOffset(false, featureScale),
      );

      expect(Math.round(mapZoom + Math.log2(512 / layer.tileSize))).toBe(5);
    },
  );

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

    const draw = (premium: boolean) =>
      drawnLayers(
        [{ key: 'S', type: 'S', setup: {} }],
        { S: { origin: 'custom', def } } as unknown as Parameters<
          typeof drawnLayers
        >[1],
        { ...options, premium },
      );

    const layers = draw(false);

    expect(layers.map((l) => l.id)).toEqual(['S', 'S/detail']);

    // Each through the coverage: the own tiles skipped where the detail has
    // them whole, the detail's where it has nothing.
    expect(layers[0]?.kind === 'raster' && layers[0].tiles[0]).toMatch(
      /^fmtile:\/\/\{z\}\/\{x\}\/\{y\}\?t=https%3A%2F%2Fesri.+&s=full/,
    );

    expect(layers[1]).toMatchObject({ maxzoom: 20 });

    // Without premium its premium zooms are the free ones enlarged.
    expect(layers[1]?.kind === 'raster' && layers[1].tiles[0]).toMatch(
      /&pz=20&pl=1&pt=[^&]*&pm=1$/,
    );

    expect(
      draw(true).every((l) => l.kind === 'raster' && !/&pl=/.test(l.tiles[0]!)),
    ).toBe(true);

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

      // Not known to lack CORS: asked directly.
      expect(params(draw('ABCDE'))).toEqual({
        t: 'https://tiles.example/{z}/{x}/{y}.png',
        d: '1',
      });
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
    const premiumDef = (url: string, layer = 'base') => ({
      type: 'O',
      layer,
      technology: 'tile',
      url,
      maxNativeZoom: 20,
      premiumFromZoom: 19,
    });

    const draw = (url: string, extra: Partial<RasterOptions>, layer?: string) =>
      drawnLayers(
        [{ key: 'O', type: 'O', setup: {} }],
        {
          O: { origin: 'custom', def: premiumDef(url, layer) },
        } as unknown as Parameters<typeof drawnLayers>[1],
        { ...options, ...extra },
      )[0];

    const params = (layer: ReturnType<typeof draw>) =>
      new URLSearchParams(
        layer?.kind === 'raster' ? layer.tiles[0]?.split('?')[1] : '',
      );

    it('are marked but for the teaser without premium', () => {
      const layer = draw('https://ortofoto.tiles.freemap.sk/{z}/{x}/{y}', {
        premiumOnlyText: 'Premium only',
      });

      expect(layer).toMatchObject({ maxzoom: 20 });

      expect(Object.fromEntries(params(layer))).toMatchObject({
        pz: '19',
        pt: 'Premium only',
      });
    });

    it('are unmarked in an overlay', () => {
      const layer = draw(
        'https://outdoor.tiles.freemap.sk/{z}/{x}/{y}',
        { premiumOnlyText: 'Premium only' },
        'overlay',
      );

      expect(layer).not.toHaveProperty('locked');

      expect(params(layer).get('pl')).toBe('1');

      expect(params(layer).has('pt')).toBe(false);
    });

    it('send the token with premium, to a server gating them only', () => {
      const gated = params(
        draw('https://ortofoto.tiles.freemap.sk/{z}/{x}/{y}', {
          premium: true,
        }),
      );

      expect(gated.get('pk')).toBe('1');

      expect(gated.has('pt')).toBe(false);

      const other = params(
        draw('https://elsewhere/{z}/{x}/{y}', { premium: true }),
      );

      expect(other.has('pz')).toBe(false);
    });
  });
});
