import {
  type LabelNames,
  localizedTextField,
} from '@shared/localizedLabels.js';
import type {
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import type { VectorLayerSpec } from './drawnLayers.js';
import { glyphsIndex, prefixFonts, prefixFormatFonts } from './glyphs.js';
import { scaleSizes } from './scaleSizes.js';
import { DEFAULT_SPRITE, prefixImages } from './sprites.js';
import { multiply } from './styleOutputs.js';

export type Sprite = { id: string; url: string };

const OPACITY_PROPS: Partial<Record<LayerSpecification['type'], string[]>> = {
  background: ['background-opacity'],
  fill: ['fill-opacity'],
  line: ['line-opacity'],
  symbol: ['icon-opacity', 'text-opacity'],
  circle: ['circle-opacity', 'circle-stroke-opacity'],
  'fill-extrusion': ['fill-extrusion-opacity'],
  heatmap: ['heatmap-opacity'],
  raster: ['raster-opacity'],
};

/**
 * A URL a style names, against the style's own, itself against the page;
 * templates kept intact.
 */
function resolveUrl(url: string, base: string): string {
  return /^[a-z][a-z\d+.-]*:/i.test(url)
    ? url
    : new URL(url, new URL(base, globalThis.location?.href)).href
        .replaceAll('%7B', '{')
        .replaceAll('%7D', '}');
}

type LayerChanges = {
  /** Put before its id and its source's. */
  prefix: string;
  minZoom: number | undefined;
  opacity: number;
  /** The names labels read, or `null` for the style's own. */
  labels: LabelNames | null;
  /** The glyph server its fonts come from, if any. */
  fontsIndex: number | undefined;
  /** The style's sprites, if their images load under the map's id. */
  spriteIds: string[] | undefined;
  featureScale: number;
};

/** A vector style's layer as drawn here. */
function vectorLayer(
  layer: LayerSpecification,
  {
    prefix,
    minZoom,
    opacity,
    labels,
    fontsIndex,
    spriteIds,
    featureScale,
  }: LayerChanges,
): LayerSpecification {
  const out = structuredClone(layer) as LayerSpecification & {
    source?: string;
    paint?: Record<string, unknown>;
    layout?: Record<string, unknown>;
  };

  out.id = `${prefix}/${layer.id}`;

  if (out.source !== undefined) {
    out.source = `${prefix}/${out.source}`;
  }

  if (minZoom !== undefined) {
    out.minzoom = Math.max(out.minzoom ?? 0, minZoom);
  }

  const { layout } = out;

  if (layout && 'text-field' in layout) {
    if (labels) {
      // A label along a line has one row.
      const onLine = !['point', undefined].includes(
        layout['symbol-placement'] as string | undefined,
      );

      layout['text-field'] =
        localizedTextField(
          layout['text-field'],
          labels,
          onLine ? ' / ' : '\n',
        ) || layout['text-field'];
    }

    // After the names, whose sections name fonts too.
    if (fontsIndex !== undefined && layer.type === 'symbol') {
      layout['text-font'] = prefixFonts(layout['text-font'], fontsIndex);

      layout['text-field'] = prefixFormatFonts(
        layout['text-field'],
        fontsIndex,
      );
    }
  }

  if (spriteIds) {
    prefixImages(out, prefix, spriteIds);
  }

  if (featureScale !== 1) {
    scaleSizes(out, featureScale);
  }

  if (opacity < 1) {
    for (const prop of OPACITY_PROPS[layer.type] ?? []) {
      out.paint = {
        ...out.paint,
        [prop]: multiply(out.paint?.[prop] ?? 1, opacity, { fallback: 1 }),
      };
    }
  }

  return out;
}

/**
 * A vector map's style as its part of the map's: its sources and layers under
 * the map's id, labelled in the names asked for, its fonts from its own glyphs
 * server, its sizes scaled, faded by the map's opacity. `taken` are the sprites
 * of the maps below it.
 */
export function vectorStyleParts(
  style: StyleSpecification,
  layer: VectorLayerSpec,
  taken: readonly Sprite[],
  {
    minZoom,
    labels,
    featureScale,
  }: Pick<LayerChanges, 'minZoom' | 'labels' | 'featureScale'>,
): {
  sources: Record<string, SourceSpecification>;
  hasGlyphs: boolean;
  sprites: Sprite[];
  layers: LayerSpecification[];
} {
  const resolve = (url: string) => resolveUrl(url, layer.url);

  const own =
    typeof style.sprite === 'string'
      ? [{ id: DEFAULT_SPRITE, url: style.sprite }]
      : (style.sprite ?? []);

  // The lowest map's images keep their names; a later map's get its id before
  // theirs, here and in its layers.
  const prefixed = taken.length > 0 && own.length > 0;

  const fontsIndex = style.glyphs
    ? glyphsIndex(resolve(style.glyphs))
    : undefined;

  const changes: LayerChanges = {
    prefix: layer.id,
    minZoom,
    opacity: layer.opacity,
    labels,
    fontsIndex,
    spriteIds: prefixed ? own.map(({ id }) => id) : undefined,
    featureScale,
  };

  return {
    sources: Object.fromEntries(
      Object.entries(style.sources).map(([id, source]) => [
        `${layer.id}/${id}`,
        {
          ...source,
          ...('url' in source && source.url && { url: resolve(source.url) }),
          ...('tiles' in source &&
            source.tiles && { tiles: source.tiles.map(resolve) }),
          ...('data' in source &&
            typeof source.data === 'string' && {
              data: resolve(source.data),
            }),
        } as SourceSpecification,
      ]),
    ),
    hasGlyphs: fontsIndex !== undefined,
    // TODO one that can't be loaded takes every map's icons with it, as
    // MapLibre loads them all at once.
    sprites: own.map((sprite, i) => {
      const url = resolve(sprite.url);

      return {
        id: prefixed ? `${layer.id}/${sprite.id}` : sprite.id,
        // MapLibre refuses a style naming one URL twice.
        url:
          taken.some((other) => other.url === url) ||
          own.slice(0, i).some((other) => resolve(other.url) === url)
            ? `${url}#${encodeURIComponent(`${layer.id}/${sprite.id}`)}`
            : url,
      };
    }),
    layers: style.layers.map((styleLayer) => vectorLayer(styleLayer, changes)),
  };
}
