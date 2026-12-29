import { createExpression } from '@maplibre/maplibre-gl-style-spec';
import {
  type LabelNames,
  localizedTextField,
} from '@shared/localizedLabels.js';
import type { StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import type {
  DrawnLayer,
  RasterLayerSpec,
  VectorLayerSpec,
} from './drawnLayers.js';
import { glyphSourceUrl, LABEL_GLYPHS, prefixFonts } from './glyphs.js';
import { buildMapStyle } from './mapStyle.js';
import { bandPointsSlot, bandSlot, SLOTS, slotIds } from './overlays/slots.js';

/** The maps' own layers, without the slots every style ends with. */
const mapLayerIds = (style: StyleSpecification) =>
  style.layers.map((l) => l.id).filter((id) => !slotIds.has(id));

const SK: LabelNames = { languages: ['sk'], latin: true, local: false };

const options = {
  offset: 0,
  featureScale: 1,
  resampling: 'linear' as const,
  labels: null,
};

const raster = (id: string): RasterLayerSpec => ({
  kind: 'raster',
  id,
  tiles: [`https://${id}/{z}/{x}/{y}`],
  tileSize: 256,
  minZoom: undefined,
  maxzoom: 19,
  opacity: 1,
});

const vector = (
  id: string,
  url: string,
  extra: Partial<VectorLayerSpec> = {},
): DrawnLayer => ({
  kind: 'vector',
  id,
  type: id,
  url,
  minZoom: undefined,
  opacity: 1,
  ...extra,
});

const style: StyleSpecification = {
  version: 8,
  glyphs: 'fonts/{fontstack}/{range}.pbf',
  sprite: 'https://s/sprite',
  sources: { omt: { type: 'vector', url: 'tiles.json' } },
  layers: [
    { id: 'bg', type: 'background' },
    {
      id: 'roads',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      minzoom: 10,
      paint: { 'line-opacity': 0.5 },
    },
    {
      id: 'names',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'place',
      layout: { 'text-field': '{name}' },
    },
    {
      id: 'refs',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'transportation_name',
      layout: { 'text-field': '{ref}' },
    },
  ],
};

const styles = { 'https://v/style.json': style };

/** The URL MapLibre asks for a layer's first font stack, as it builds it. */
const glyphRequest = (
  out: StyleSpecification,
  layerId: string,
  range: string,
) => {
  const font = out.layers.find((l) => l.id === layerId)?.layout?.[
    'text-font' as never
  ] as unknown;

  const fonts = (
    Array.isArray(font) && font[0] === 'literal' ? font[1] : font
  ) as string[];

  return out
    .glyphs!.replace('{fontstack}', fonts.join(','))
    .replace('{range}', range);
};

describe('buildMapStyle', () => {
  it('samples a pixel-exact raster smoothly where its last tiles are enlarged', () => {
    const style = buildMapStyle(
      [raster('O')],
      {},
      {
        ...options,
        offset: 0.19,
        resampling: 'nearest',
      },
    );

    expect(
      style.layers.find((l) => l.id === 'O')?.paint?.[
        'raster-resampling' as never
      ],
    ).toEqual(['step', ['zoom'], 'nearest', 18.69, 'linear']);
  });

  it('gives a raster source its lowest tiles, never past its deepest', () => {
    const minzoom = (minTileZoom: number | undefined) => {
      const { sources } = buildMapStyle(
        [{ ...raster('O'), minTileZoom }],
        {},
        options,
      );

      return (sources['O'] as { minzoom?: number }).minzoom;
    };

    expect(minzoom(undefined)).toBeUndefined();
    expect(minzoom(5)).toBe(5);
    expect(minzoom(20)).toBe(19);
  });

  it('copies pixels on a globe only once it is drawn flat', () => {
    const resampling = (maxzoom: number) =>
      buildMapStyle(
        [{ ...raster('O'), maxzoom }],
        {},
        { ...options, globe: true, resampling: 'nearest' },
      ).layers.find((l) => l.id === 'O')?.paint?.['raster-resampling' as never];

    expect(resampling(19)).toEqual([
      'step',
      ['zoom'],
      'linear',
      9.99,
      'nearest',
      18.5,
      'linear',
    ]);

    expect(resampling(10)).toBe('linear');
  });

  it("keeps every terrain model's source, the terrain on the chosen one", () => {
    const style = buildMapStyle(
      [raster('X')],
      {},
      {
        ...options,
        terrain: {
          tiles: { dtm: ['t/{z}/{x}/{y}'], 'dsm-dtm': ['s/{z}/{x}/{y}'] },
          maxzoom: 15,
          model: 'dsm-dtm',
          on: true,
          exaggeration: 1.5,
        },
      },
    );

    expect(Object.keys(style.sources)).toEqual(
      expect.arrayContaining(['#terrain/dtm', '#terrain/dsm-dtm']),
    );

    expect(style.terrain).toEqual({
      source: '#terrain/dsm-dtm',
      exaggeration: 1.5,
    });
  });

  it('gives the projection either way, so turning the globe off is a change', () => {
    expect(buildMapStyle([raster('X')], {}, options).projection).toEqual({
      type: 'mercator',
    });

    expect(
      buildMapStyle([raster('X')], {}, { ...options, globe: true }).projection,
    ).toEqual({
      type: [
        'interpolate',
        ['linear'],
        ['zoom'],
        8.99,
        'vertical-perspective',
        9.99,
        'mercator',
      ],
    });
  });

  it('ends with the slots features are drawn under, a band per feature', () => {
    const out = buildMapStyle([raster('X')], {}, options);

    const ids = out.layers.map((l) => l.id);

    // The photos the lowest, under every line.
    expect(ids.slice(0, 2)).toEqual(['X', bandSlot('I', 'areas')]);

    expect(ids.indexOf(bandPointsSlot('I'))).toBeLessThan(
      ids.indexOf(bandSlot('route', 'areas')),
    );

    // Wikipedia over every line, under every pin.
    expect(ids.indexOf(bandPointsSlot('w'))).toBeGreaterThan(
      ids.indexOf(bandSlot('gps-recorder', 'over')),
    );

    expect(ids.indexOf(bandPointsSlot('w'))).toBeLessThan(
      ids.indexOf(bandPointsSlot('A')),
    );

    const route = ids.indexOf(bandSlot('route', 'casing'));

    expect(ids.indexOf(bandSlot('route', 'lines'))).toBeGreaterThan(route);

    // Drawings lie over the planned route, as in the Map layers panel.
    expect(ids.indexOf(bandSlot('data', 'areas'))).toBeGreaterThan(
      ids.indexOf(bandSlot('route', 'over')),
    );

    expect(ids.slice(-3)).toEqual([
      SLOTS.points,
      SLOTS.photoThumbnails,
      SLOTS.labels,
    ]);
  });

  it("stacks the features' lines and markers in the order given, top first", () => {
    const out = buildMapStyle(
      [raster('X')],
      {},
      {
        ...options,
        featureZ: { route: 2, data: 1 },
      },
    );

    const ids = out.layers.map((l) => l.id);

    expect(ids.indexOf(bandSlot('route', 'areas'))).toBeGreaterThan(
      ids.indexOf(bandSlot('data', 'over')),
    );

    expect(ids.indexOf(bandPointsSlot('route'))).toBeGreaterThan(
      ids.indexOf(bandPointsSlot('data')),
    );
  });

  it("puts a feature's lines under a map stacked over it, its pins over all", () => {
    const out = buildMapStyle(
      [raster('X'), { ...raster('h'), z: 1 }, { ...raster('t'), z: 3 }],
      {},
      { ...options, featureZ: { route: 2 } },
    );

    const ids = out.layers.map((l) => l.id);

    expect(ids.slice(0, 2)).toEqual(['X', 'h']);

    expect(ids.indexOf(bandSlot('route', 'areas'))).toBe(2);

    expect(ids[ids.indexOf('t') - 1]).toBe(bandSlot('route', 'over'));

    expect(ids.indexOf(bandPointsSlot('route'))).toBeGreaterThan(
      ids.indexOf(bandSlot('gps-recorder', 'over')),
    );

    expect(ids.indexOf(bandSlot('data', 'areas'))).toBeGreaterThan(
      ids.indexOf('t'),
    );

    // Each slot once.
    expect(ids.filter((id) => slotIds.has(id)).toSorted()).toEqual(
      [...slotIds].toSorted(),
    );
  });

  it("puts a vector map's sources and layers under its own id, in order", () => {
    const out = buildMapStyle(
      [raster('X'), vector('VO', 'https://v/style.json'), raster('xh')],
      styles,
      options,
    );

    expect(mapLayerIds(out)).toEqual([
      'X',
      'VO/bg',
      'VO/roads',
      'VO/names',
      'VO/refs',
      'xh',
    ]);

    expect(Object.keys(out.sources)).toEqual(['X', 'VO/omt', 'xh']);

    expect(out.layers[2]).toMatchObject({ source: 'VO/omt' });
  });

  it('resolves relative URLs against the style, templates intact', () => {
    const out = buildMapStyle(
      [vector('VO', 'https://v/style.json')],
      styles,
      options,
    );

    expect(glyphSourceUrl(glyphRequest(out, 'VO/names', '0-255'))).toBe(
      'https://v/fonts/Open%20Sans%20Regular,Arial%20Unicode%20MS%20Regular/0-255.pbf',
    );

    expect(out.sources['VO/omt']).toMatchObject({
      url: 'https://v/tiles.json',
    });
  });

  it("takes each map's fonts from its own glyphs, the overlays' elsewhere", () => {
    const other: StyleSpecification = {
      ...style,
      glyphs: 'https://w/glyphs/{fontstack}/{range}.pbf',
      layers: [
        {
          id: 'names',
          type: 'symbol',
          source: 'omt',
          'source-layer': 'place',
          layout: {
            'text-field': '{name}',
            'text-font': ['literal', ['noto_sans_regular']],
          },
        },
      ],
    };

    const out = buildMapStyle(
      [
        vector('A', 'https://v/style.json'),
        vector('B', 'https://w/style.json'),
        vector('C', 'https://v/style.json'),
      ],
      { ...styles, 'https://w/style.json': other },
      options,
    );

    expect(glyphSourceUrl(glyphRequest(out, 'B/names', '256-511'))).toBe(
      'https://w/glyphs/noto_sans_regular/256-511.pbf',
    );

    expect(glyphRequest(out, 'C/names', '0-255')).toBe(
      glyphRequest(out, 'A/names', '0-255'),
    );

    expect(
      glyphSourceUrl(
        out
          .glyphs!.replace('{fontstack}', 'Noto Sans Bold')
          .replace('{range}', '0-255'),
      ),
    ).toBe(
      LABEL_GLYPHS.replace('{fontstack}', 'Noto%20Sans%20Bold').replace(
        '{range}',
        '0-255',
      ),
    );

    // Another server joining must not reload every label.
    expect(
      buildMapStyle([vector('A', 'https://v/style.json')], styles, options)
        .glyphs,
    ).toBe(out.glyphs);
  });

  it("routes the fonts of a label's format sections", () => {
    const formatted: StyleSpecification = {
      ...style,
      glyphs: 'https://f/glyphs/{fontstack}/{range}.pbf',
      layers: [
        {
          id: 'names',
          type: 'symbol',
          source: 'omt',
          'source-layer': 'place',
          layout: {
            'text-field': [
              'format',
              ['get', 'ref'],
              { 'text-font': ['literal', ['noto_sans_bold']] },
            ],
          },
        },
      ],
    };

    const out = buildMapStyle(
      [vector('F', 'https://f/style.json')],
      { 'https://f/style.json': formatted },
      options,
    );

    const field = out.layers.find((l) => l.id === 'F/names')?.layout?.[
      'text-field' as never
    ] as unknown as [string, unknown, { 'text-font': [string, string[]] }];

    expect(
      glyphSourceUrl(
        out
          .glyphs!.replace('{fontstack}', field[2]['text-font'][1].join(','))
          .replace('{range}', '0-255'),
      ),
    ).toBe('https://f/glyphs/noto_sans_bold/0-255.pbf');
  });

  it("finds each map's images in its own sprites", () => {
    const images: [unknown, unknown][] = [
      ['peak', 'B/default:peak'],
      ['', ''],
      [
        ['get', 'class'],
        ['concat', 'B/default:', ['get', 'class']],
      ],
      [
        ['step', ['zoom'], 'dot', 10, ''],
        ['step', ['zoom'], 'B/default:dot', 10, ''],
      ],
      [
        ['match', ['get', 'a'], 'x', 'ix', ['y', 'z'], ['get', 'b'], 'other'],
        [
          'match',
          ['get', 'a'],
          'x',
          'B/default:ix',
          ['y', 'z'],
          ['concat', 'B/default:', ['get', 'b']],
          'B/default:other',
        ],
      ],
      [
        ['case', ['has', 'a'], 'p', ['has', 'b'], 'q', 'r'],
        [
          'case',
          ['has', 'a'],
          'B/default:p',
          ['has', 'b'],
          'B/default:q',
          'B/default:r',
        ],
      ],
      [
        ['coalesce', ['image', ['get', 'a']], ['image', 'b']],
        [
          'coalesce',
          ['image', ['concat', 'B/default:', ['get', 'a']]],
          ['image', 'B/default:b'],
        ],
      ],
      [
        ['coalesce', ['case', ['has', 'a'], ['image', 'a'], ['image', 'b']]],
        [
          'coalesce',
          [
            'case',
            ['has', 'a'],
            ['image', 'B/default:a'],
            ['image', 'B/default:b'],
          ],
        ],
      ],
      [
        ['coalesce', ['get', 'a'], ['image', 'b']],
        [
          'coalesce',
          ['image', ['concat', 'B/default:', ['get', 'a']]],
          ['image', 'B/default:b'],
        ],
      ],
      [
        ['concat', 'default:', ['get', 'a']],
        ['concat', 'B/', 'default:', ['get', 'a']],
      ],
      [
        {
          stops: [
            [5, 'a'],
            [9, 'b'],
          ],
          default: 'c',
        },
        {
          stops: [
            [5, 'B/default:a'],
            [9, 'B/default:b'],
          ],
          default: 'B/default:c',
        },
      ],
      [
        { type: 'identity', property: 'a' },
        ['concat', 'B/default:', ['get', 'a']],
      ],
      [
        { type: 'identity', property: 'a', default: 'b' },
        ['concat', 'B/default:', ['coalesce', ['get', 'a'], 'b']],
      ],
      // A zoom curve stays outermost, or the style is refused.
      [
        ['coalesce', ['step', ['zoom'], 'a', 9, 'b'], 'c'],
        [
          'coalesce',
          ['step', ['zoom'], 'B/default:a', 9, 'B/default:b'],
          'B/default:c',
        ],
      ],
    ];

    const withImages = {
      ...style,
      layers: images.map(([image], i) => ({
        id: `i${i}`,
        type: 'symbol',
        source: 'omt',
        'source-layer': 'poi',
        layout: { 'icon-image': image },
      })),
    } as unknown as StyleSpecification;

    const out = buildMapStyle(
      [
        vector('A', 'https://v/style.json'),
        vector('B', 'https://v/style.json'),
      ],
      { 'https://v/style.json': withImages },
      options,
    );

    expect(out.sprite).toEqual([
      { id: 'default', url: 'https://s/sprite' },
      // Its own URL, as MapLibre refuses one named twice.
      { id: 'B/default', url: 'https://s/sprite#B%2Fdefault' },
    ]);

    const iconImages = (map: string) =>
      out.layers
        .filter((l) => l.id.startsWith(`${map}/`))
        .map((l) => (l.layout as Record<string, unknown>)['icon-image']);

    expect(iconImages('A')).toEqual(images.map(([image]) => image));

    expect(iconImages('B')).toEqual(images.map(([, prefixed]) => prefixed));
  });

  it("points a named sprite's images at it", () => {
    const named = {
      ...style,
      sprite: [{ id: 'base', url: 'https://s/base' }],
      layers: [
        {
          id: 'area',
          type: 'fill',
          source: 'omt',
          'source-layer': 'site',
          paint: { 'fill-pattern': 'base:striped' },
        },
      ],
    } as StyleSpecification;

    const out = buildMapStyle(
      [
        vector('A', 'https://v/style.json'),
        vector('B', 'https://w/style.json'),
      ],
      { ...styles, 'https://w/style.json': named },
      options,
    );

    expect(out.layers.find((l) => l.id === 'B/area')).toMatchObject({
      paint: { 'fill-pattern': 'B/base:striped' },
    });
  });

  it('leaves out a vector map whose style has not arrived', () => {
    const out = buildMapStyle(
      [raster('X'), vector('VO', 'https://v/other.json')],
      styles,
      options,
    );

    expect(mapLayerIds(out)).toEqual(['X']);
    expect(out.glyphs).toBeUndefined();
  });

  it("raises a layer's min zoom to the map's, in MapLibre's zoom", () => {
    const out = buildMapStyle(
      [vector('VO', 'https://v/style.json', { minZoom: 13 })],
      styles,
      options,
    );

    expect(out.layers.find((l) => l.id === 'VO/bg')?.minzoom).toBe(12);
    expect(out.layers.find((l) => l.id === 'VO/roads')?.minzoom).toBe(12);
  });

  it('fades an opacity given by an expression too', () => {
    const faded = {
      ...style,
      layers: [
        {
          id: 'roads',
          type: 'line',
          source: 'omt',
          'source-layer': 'transportation',
          paint: {
            'line-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 9, 1],
          },
        },
      ],
    } as StyleSpecification;

    const out = buildMapStyle(
      [vector('VO', 'https://v/style.json', { opacity: 0.5 })],
      { 'https://v/style.json': faded },
      options,
    );

    expect(out.layers[0]).toMatchObject({
      paint: {
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 9, 0.5],
      },
    });
  });

  it('fades numeric opacities by the map opacity', () => {
    const out = buildMapStyle(
      [vector('VO', 'https://v/style.json', { opacity: 0.5 })],
      styles,
      options,
    );

    expect(out.layers.find((l) => l.id === 'VO/roads')).toMatchObject({
      paint: { 'line-opacity': 0.25 },
    });

    expect(out.layers.find((l) => l.id === 'VO/bg')).toMatchObject({
      paint: { 'background-opacity': 0.5 },
    });
  });

  it('labels names in the language, refs left alone', () => {
    const out = buildMapStyle([vector('VO', 'https://v/style.json')], styles, {
      ...options,
      labels: SK,
    });

    expect(out.layers.find((l) => l.id === 'VO/names')).toMatchObject({
      layout: { 'text-field': localizedTextField('{name}', SK) },
    });

    expect(out.layers.find((l) => l.id === 'VO/refs')).toMatchObject({
      layout: { 'text-field': '{ref}' },
    });

    // The fetched style is shared and must stay as it came.
    expect(style.layers[2]).toMatchObject({
      layout: { 'text-field': '{name}' },
    });
  });

  it('stretches an image layer between its corners', () => {
    const out = buildMapStyle(
      [
        {
          kind: 'image',
          id: 'v',
          url: 'blob:x',
          bounds: [18, 48, 19, 49],
          opacity: 0.5,
        },
      ],
      styles,
      options,
    );

    expect(out.sources['v']).toEqual({
      type: 'image',
      url: 'blob:x',
      coordinates: [
        [18, 49],
        [19, 49],
        [19, 48],
        [18, 48],
      ],
    });

    expect(out.layers[0]).toMatchObject({
      type: 'raster',
      source: 'v',
      paint: { 'raster-opacity': 0.5 },
    });
  });

  it('gives a raster layer no min zoom at or below 0', () => {
    const out = buildMapStyle(
      [{ ...raster('O'), minZoom: 1 }],
      styles,
      options,
    );

    expect(out.layers[0]?.minzoom).toBeUndefined();
  });

  it("takes a style's sprite array, prefixed past the lowest map", () => {
    const arrayStyle: StyleSpecification = {
      ...style,
      sprite: [{ id: 'poi', url: 'sprites/poi' }],
    };

    const out = buildMapStyle(
      [
        vector('A', 'https://v/style.json'),
        vector('B', 'https://w/style.json'),
      ],
      { ...styles, 'https://w/style.json': arrayStyle },
      options,
    );

    expect(out.sprite).toEqual([
      { id: 'default', url: 'https://s/sprite' },
      { id: 'B/poi', url: 'https://w/sprites/poi' },
    ]);
  });

  it('names no sprite URL twice, and every one in full', () => {
    const twice: StyleSpecification = {
      ...style,
      sprite: [
        { id: 'default', url: '//s/a' },
        { id: 'poi', url: '//s/a' },
      ],
    };

    const out = buildMapStyle(
      [vector('A', 'https://v/style.json')],
      { 'https://v/style.json': twice },
      options,
    );

    expect(out.sprite).toEqual([
      { id: 'default', url: 'https://s/a' },
      { id: 'poi', url: 'https://s/a#A%2Fpoi' },
    ]);
  });

  it('leaves out a style that fails, keeping the rest', () => {
    const broken = { version: 8, layers: [] } as unknown as StyleSpecification;

    const out = buildMapStyle(
      [raster('X'), vector('C', 'https://c/style.json')],
      { 'https://c/style.json': broken },
      options,
    );

    expect(mapLayerIds(out)).toEqual(['X']);
  });

  it("resolves a source's own tile templates", () => {
    const tiled: StyleSpecification = {
      ...style,
      sources: {
        omt: { type: 'vector', tiles: ['tiles/{z}/{x}/{y}.pbf'] },
      },
    };

    const out = buildMapStyle(
      [vector('VO', 'https://v/a/style.json')],
      { 'https://v/a/style.json': tiled },
      options,
    );

    expect(out.sources['VO/omt']).toMatchObject({
      tiles: ['https://v/a/tiles/{z}/{x}/{y}.pbf'],
    });
  });
});

/** What the label reads for a feature, as MapLibre evaluates it. */
function label(
  textField: unknown,
  properties: Record<string, unknown>,
  zoom = 14,
  names: LabelNames = SK,
): string {
  const expression = createExpression(
    localizedTextField(textField, names),
    'formatted',
  );

  if (expression.result === 'error') {
    throw new Error(expression.value.map((err) => err.message).join());
  }

  return String(
    expression.value.evaluate({ zoom }, { type: 'Point', properties }),
  );
}

describe('localizedTextField', () => {
  const patras = { name: 'Πάτρα', 'name:latin': 'Patras', 'name:sk': 'Patra' };

  const agrinio = { name: 'Αγρίνιο', 'name:latin': 'Agrinio' };

  it('reads the name in the language, in either schema', () => {
    expect(label('{name}', patras)).toBe('Patra');

    expect(label('{name:en}', { name: 'Wien', name_sk: 'Viedeň' })).toBe(
      'Viedeň',
    );
  });

  it('falls back to a Latin name only for a name in another script', () => {
    expect(label('{name}', agrinio)).toBe('Agrinio');

    expect(label('{name}', { name: 'Αστακός', name_en: 'Astakos' })).toBe(
      'Astakos',
    );

    expect(label('{name}', { name: 'Αστακός' })).toBe('Αστακός');

    for (const name of ['Győr', 'Ấp Bắc', '„U Zlatého“', '1. mája']) {
      expect(label('{name}', { name, 'name:en': 'English' })).toBe(name);
    }
  });

  it('replaces only the name in a combined label', () => {
    const ele = ['concat', ['get', 'name'], '\n', ['get', 'ele'], ' m'];

    expect(label(ele, { ...patras, ele: 5 })).toBe('Patra\n5 m');

    expect(label('{name} {ele}m', { ...patras, ele: 5 })).toBe('Patra 5m');
  });

  it('lets a label of an unnamed feature fall through', () => {
    expect(
      label(['coalesce', ['get', 'name:en'], ['get', 'ref']], { ref: 'D1' }),
    ).toBe('D1');
  });

  it('reads two joined names as one', () => {
    expect(
      label(
        ['concat', ['get', 'name:latin'], '\n', ['get', 'name:nonlatin']],
        patras,
      ),
    ).toBe('Patra');

    expect(
      label('{name:latin}\n{name:nonlatin} {ele}m', { ...patras, ele: 5 }),
    ).toBe('Patra 5m');
  });

  it('reads joined names as one in brackets, sections and coalesces', () => {
    expect(label('{name} ({name:en})', patras)).toBe('Patra');

    expect(label('{name} ({name:en}) {ele}m', { ...patras, ele: 5 })).toBe(
      'Patra 5m',
    );

    expect(
      label(
        [
          'format',
          ['get', 'name:latin'],
          {},
          '\n',
          {},
          ['get', 'name:nonlatin'],
          { 'font-scale': 0.8 },
          ['get', 'ele'],
          {},
        ],
        { ...patras, ele: '5' },
      ),
    ).toBe('Patra5');

    expect(
      label(
        [
          'concat',
          ['coalesce', ['get', 'name:latin'], ''],
          '\n',
          ['coalesce', ['get', 'name:nonlatin'], ''],
        ],
        patras,
      ),
    ).toBe('Patra');
  });

  it('keeps the name the style reads when there is no other', () => {
    expect(label('{name_en}', { name_en: 'Vienna' })).toBe('Vienna');
  });

  it('keeps a script the chosen language uses, or every one', () => {
    const uk: LabelNames = { ...SK, languages: ['uk'] };

    const varna = { name: 'Варна', 'name:latin': 'Varna' };

    expect(label('{name}', varna, 14, uk)).toBe('Варна');
    expect(label('{name}', agrinio, 14, uk)).toBe('Agrinio');
    expect(label('{name}', agrinio, 14, { ...SK, latin: false })).toBe(
      'Αγρίνιο',
    );
  });

  it('reads the local names when no language is asked for', () => {
    const local: LabelNames = { languages: [], latin: true, local: true };

    expect(label('{name:en}', patras, 14, local)).toBe('Πάτρα');
  });

  it('adds the local name where it differs', () => {
    const both: LabelNames = { ...SK, local: true };

    expect(label('{name}', patras, 14, both)).toBe('Patra\nΠάτρα');
    expect(label('{name}', { name: 'Győr' }, 14, both)).toBe('Győr');
    expect(label('{name_en}', { name_en: 'Vienna' }, 14, both)).toBe('Vienna');

    expect(
      label(
        '{name:latin}\n{name:nonlatin} {ele}m',
        { ...patras, ele: 5 },
        14,
        both,
      ),
    ).toBe('Patra\nΠάτρα 5m');
  });

  it("compares the style's own name with given texts", () => {
    const vienna = { name: 'Wien', 'name:sk': 'Viedeň' };

    const name = ['get', 'name'];

    for (const textField of [
      ['match', name, 'Wien', name, 'other'],
      ['case', ['==', name, 'Wien'], name, 'other'],
      ['case', ['in', name, ['literal', ['Wien']]], name, 'other'],
    ]) {
      expect(label(textField, vienna)).toBe('Viedeň');
    }
  });

  it('tests and measures the name shown', () => {
    const vienna = {
      name: 'Wien (Stadt)',
      'name:en': 'Vienna',
      'name:sk': 'Viedeň (mesto)',
    };

    const name = ['get', 'name'];

    const english = ['get', 'name:en'];

    expect(label(['slice', name, 0, ['index-of', ' (', name]], vienna)).toBe(
      'Viedeň',
    );

    expect(
      label(['case', ['to-boolean', english], english, ''], {
        name: 'Wien',
        'name:sk': 'Viedeň',
      }),
    ).toBe('Viedeň');

    expect(
      label(
        [
          'concat',
          name,
          ['case', ['!=', name, english], ['concat', ' / ', english], ''],
        ],
        vienna,
      ),
    ).toBe('Viedeň (mesto)');
  });

  it('localizes a legacy zoom function', () => {
    const textField = {
      stops: [
        [8, ' '],
        [9, '{iata}'],
        [12, '{name:en}'],
      ],
    };

    const airport = { ...patras, iata: 'GPA' };

    expect(label(textField, airport, 5)).toBe(' ');
    expect(label(textField, airport, 10)).toBe('GPA');
    expect(label(textField, airport, 12)).toBe('Patra');
  });

  it('routes the fonts of a legacy zoom function', () => {
    expect(
      prefixFonts({ base: 1, stops: [[0, ['Open Sans Regular']]] }, 2),
    ).toEqual({ base: 1, stops: [[0, ['fm2-Open Sans Regular']]] });
  });

  it('keeps refs, house numbers and labels without a name', () => {
    expect(localizedTextField(['get', 'ref'], SK)).toBeUndefined();
    expect(localizedTextField('{housenumber}', SK)).toBeUndefined();

    expect(
      localizedTextField(['concat', ['get', 'ele'], ' m'], SK),
    ).toBeUndefined();
  });
});
