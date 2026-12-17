import {
  type LabelNames,
  localizedTextField,
} from '@shared/localizedLabels.js';
import type {
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import type { DrawnLayer } from './drawnLayers.js';
import {
  GLYPHS_URL,
  glyphsIndex,
  prefixFonts,
  prefixFormatFonts,
} from './glyphs.js';
import { slotLayers } from './overlays/slots.js';
import { scaleSizes } from './scaleSizes.js';
import { DEFAULT_SPRITE, prefixImages } from './sprites.js';
import { multiply } from './styleOutputs.js';
import { toMaplibreZoom } from './zoom.js';

export type StyleOptions = {
  /** As for `toMaplibreZoom`. */
  offset: number;
  /** How many times larger the vector maps' labels, icons and lines are. */
  featureScale: number;
  resampling: 'linear' | 'nearest';
  /** The names labels read, or `null` for the style's own. */
  labels: LabelNames | null;
  /**
   * The Terrarium tiles of each elevation model, up to their deepest zoom, the
   * one 3D terrain is drawn from, and whether it is. Every model's source
   * stays, fetching nothing unused, as removing a source terrain uses fails the
   * diff and rebuilds the style; a switch only points the terrain elsewhere.
   */
  terrain?: {
    tiles: Record<string, string[]>;
    maxzoom: number;
    model: string;
    on: boolean;
    exaggeration: number;
  };
  /** The world as a globe at low zooms. */
  globe?: boolean;
};

const HAZE = '#dfe9f2';

/**
 * Above the horizon of a tilted map, which is otherwise transparent; the haze
 * fades distant terrain, hiding where the drawn ground ends, and a globe's
 * atmosphere goes as the zoom nears the ground.
 */
const SKY: StyleSpecification['sky'] = {
  'sky-color': '#88c6fc',
  'horizon-color': HAZE,
  'fog-color': HAZE,
  'sky-horizon-blend': 0.8,
  'horizon-fog-blend': 0.8,
  // From three quarters of the way to the horizon, so nearby relief stays crisp.
  'fog-ground-blend': 0.75,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.8, 6, 0],
};

/** A terrain model's source; no map's id can take it, as those have no `#`. */
export const terrainSource = (model: string) => `#terrain/${model}`;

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

/**
 * A vector style's layer as drawn here: under its own id and source, from the
 * map's min zoom, labelled in the names asked for and in fonts from its glyphs
 * template, its images from `spriteIds` if those load under the map's id, its
 * sizes scaled, faded by the map's opacity.
 */
function vectorLayer(
  layer: LayerSpecification,
  prefix: string,
  minZoom: number | undefined,
  opacity: number,
  labels: LabelNames | null,
  fontsIndex: number | undefined,
  spriteIds: string[] | undefined,
  featureScale: number,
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

  if (labels && out.layout && 'text-field' in out.layout) {
    // A label along a line has one row.
    const onLine = !['point', undefined].includes(
      out.layout['symbol-placement'] as string | undefined,
    );

    const localized = localizedTextField(
      out.layout['text-field'],
      labels,
      onLine ? ' / ' : '\n',
    );

    if (localized) {
      out.layout['text-field'] = localized;
    }
  }

  if (
    fontsIndex !== undefined &&
    layer.type === 'symbol' &&
    out.layout &&
    'text-field' in out.layout
  ) {
    out.layout['text-font'] = prefixFonts(out.layout['text-font'], fontsIndex);

    out.layout['text-field'] = prefixFormatFonts(
      out.layout['text-field'],
      fontsIndex,
    );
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
 * The map's whole style: every drawn layer in order, a vector map's sources and
 * layers under its own id. A vector map whose style hasn't arrived is left out.
 * Each vector map's fonts come from its own glyphs server (see `glyphs.ts`) and
 * its icons from its own sprites.
 */
export function buildMapStyle(
  layers: DrawnLayer[],
  styles: Readonly<Record<string, StyleSpecification>>,
  { offset, featureScale, resampling, labels, terrain, globe }: StyleOptions,
): StyleSpecification {
  const sources: Record<string, SourceSpecification> = {};

  const out: LayerSpecification[] = [];

  let hasGlyphs = false;

  const sprites: { id: string; url: string }[] = [];

  // None at or below 0: MapLibre refuses a negative one, and 0 would hide the
  // layer at the store's lowest zooms.
  const minZoomOf = (zoom: number | undefined) => {
    const minzoom =
      zoom === undefined ? undefined : toMaplibreZoom(zoom, offset);

    return minzoom === undefined || minzoom <= 0 ? undefined : minzoom;
  };

  for (const layer of layers) {
    if (layer.kind === 'raster') {
      sources[layer.id] = {
        type: 'raster',
        tiles: layer.tiles,
        tileSize: layer.tileSize,
        maxzoom: layer.maxzoom,
      };

      const minzoom = minZoomOf(layer.minZoom);

      out.push({
        id: layer.id,
        type: 'raster',
        source: layer.id,
        ...(minzoom !== undefined && { minzoom }),
        paint: {
          'raster-opacity': layer.opacity,
          'raster-resampling':
            resampling === 'nearest'
              ? // Smooth where the last level's tiles are enlarged, which
                // nearest would draw as blocks.
                [
                  'step',
                  ['zoom'],
                  'nearest',
                  toMaplibreZoom(
                    layer.maxzoom - Math.log2(256 / layer.tileSize) + 0.5,
                    offset,
                  ),
                  'linear',
                ]
              : resampling,
        },
      });

      continue;
    }

    if (layer.kind === 'image') {
      const [west, south, east, north] = layer.bounds;

      sources[layer.id] = {
        type: 'image',
        url: layer.url,
        coordinates: [
          [west, north],
          [east, north],
          [east, south],
          [west, south],
        ],
      };

      out.push({
        id: layer.id,
        type: 'raster',
        source: layer.id,
        paint: {
          'raster-opacity': layer.opacity,
        },
      });

      continue;
    }

    if (layer.kind === 'color') {
      const minzoom = minZoomOf(layer.minZoom);

      out.push({
        id: layer.id,
        type: 'background',
        ...(minzoom !== undefined && { minzoom }),
        paint: {
          'background-color': layer.color,
          'background-opacity': layer.opacity,
        },
      });

      continue;
    }

    const style = styles[layer.url];

    if (!style) {
      continue;
    }

    const resolve = (url: string) => resolveUrl(url, layer.url);

    // Built apart and added whole: a style that fails here (a custom map's,
    // say) is left out rather than taking the map down with it.
    let merged: {
      sources: Record<string, SourceSpecification>;
      glyphs: boolean;
      sprites: { id: string; url: string }[];
      layers: LayerSpecification[];
    };

    try {
      // The lowest map's images keep their names; a later map's get its id
      // before theirs, here and in its layers.
      const own =
        typeof style.sprite === 'string'
          ? [{ id: DEFAULT_SPRITE, url: style.sprite }]
          : (style.sprite ?? []);

      const prefixed = sprites.length > 0 && own.length > 0;

      const minZoom = minZoomOf(layer.minZoom);

      const glyphs = style.glyphs
        ? glyphsIndex(resolve(style.glyphs))
        : undefined;

      merged = {
        sources: Object.fromEntries(
          Object.entries(style.sources).map(([id, source]) => [
            `${layer.id}/${id}`,
            {
              ...source,
              ...('url' in source &&
                source.url && { url: resolve(source.url) }),
              ...('tiles' in source &&
                source.tiles && { tiles: source.tiles.map(resolve) }),
              ...('data' in source &&
                typeof source.data === 'string' && {
                  data: resolve(source.data),
                }),
            } as SourceSpecification,
          ]),
        ),
        glyphs: glyphs !== undefined,
        // TODO one that can't be loaded takes every map's icons with it, as
        // MapLibre loads them all at once.
        sprites: own.map((sprite, i) => {
          const url = resolve(sprite.url);

          return {
            id: prefixed ? `${layer.id}/${sprite.id}` : sprite.id,
            // MapLibre refuses a style naming one URL twice.
            url:
              sprites.some((other) => other.url === url) ||
              own.slice(0, i).some((other) => resolve(other.url) === url)
                ? `${url}#${encodeURIComponent(`${layer.id}/${sprite.id}`)}`
                : url,
          };
        }),
        layers: style.layers.map((styleLayer) =>
          vectorLayer(
            styleLayer,
            layer.id,
            minZoom,
            layer.opacity,
            labels,
            glyphs,
            prefixed ? own.map(({ id }) => id) : undefined,
            featureScale,
          ),
        ),
      };
    } catch (err) {
      console.error(`style ${layer.url}:`, err);

      continue;
    }

    Object.assign(sources, merged.sources);

    hasGlyphs ||= merged.glyphs;

    sprites.push(...merged.sprites);

    out.push(...merged.layers);
  }

  for (const [model, tiles] of Object.entries(terrain?.tiles ?? {})) {
    sources[terrainSource(model)] = {
      type: 'raster-dem',
      encoding: 'terrarium',
      tiles,
      tileSize: 256,
      maxzoom: terrain!.maxzoom,
    };
  }

  return {
    version: 8,
    ...(hasGlyphs && { glyphs: GLYPHS_URL }),
    ...(sprites.length && { sprite: sprites }),
    sources,
    layers: [...out, ...slotLayers],
    ...(terrain?.on && {
      terrain: {
        source: terrainSource(terrain.model),
        exaggeration: terrain.exaggeration,
      },
    }),
    // Always given, so turning it off is a change the diff applies.
    projection: { type: globe ? 'globe' : 'mercator' },
    sky: SKY,
  };
}
