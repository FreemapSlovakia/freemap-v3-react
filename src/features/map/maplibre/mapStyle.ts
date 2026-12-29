import { STACKED_FEATURE_IDS } from '@features/mapSettings/mapFeatureIds.js';
import type { LabelNames } from '@shared/localizedLabels.js';
import type {
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import { GLOBE_FLAT_ZOOM } from '../model/zoomSnap.js';
import type { DrawnLayer } from './drawnLayers.js';
import { GLYPHS_URL } from './glyphs.js';
import { bandSlots, topSlots } from './overlays/slots.js';
import { type Sprite, vectorStyleParts } from './vectorStyle.js';
import { layerMinZoom, toMaplibreZoom } from './zoom.js';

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
  /** How far under its min zoom a raster layer draws (`globeMinZoomSlack`). */
  rasterSlack?: number;
  /**
   * Where each feature stacks, on the scale of the layers' `z`; over every map,
   * in the default order, by default. See `overlayZIndexSelector`.
   */
  featureZ?: Readonly<Record<string, number>>;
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

/**
 * The map's whole style: every drawn layer in order, bottom first by `z`, with
 * the features' slots among them, a vector map's as `vectorStyleParts` has
 * them. A vector map whose style hasn't arrived is left out.
 */
export function buildMapStyle(
  layers: DrawnLayer[],
  styles: Readonly<Record<string, StyleSpecification>>,
  {
    offset,
    featureScale,
    resampling,
    labels,
    terrain,
    globe,
    rasterSlack = 0,
    featureZ = {},
  }: StyleOptions,
): StyleSpecification {
  const sources: Record<string, SourceSpecification> = {};

  const out: LayerSpecification[] = [];

  // On the zoom grid, so the first flat step draws pixel-exact; a bit below it,
  // as a float error there would leave the globe a trace round.
  const globeFlatFrom = toMaplibreZoom(GLOBE_FLAT_ZOOM, offset) - 0.01;

  let hasGlyphs = false;

  const sprites: Sprite[] = [];

  // None at or below 0: MapLibre refuses a negative one, and 0 would hide the
  // layer at the store's lowest zooms.
  const minZoomOf = (zoom: number | undefined) => {
    const minzoom = zoom === undefined ? undefined : layerMinZoom(zoom, offset);

    return minzoom === undefined || minzoom <= 0 ? undefined : minzoom;
  };

  const rasterMinZoomOf = (zoom: number | undefined) =>
    minZoomOf(zoom && zoom - rasterSlack);

  const zOf = (id: string) => featureZ[id] ?? Number.POSITIVE_INFINITY;

  // Bottom first; reversed before the sort, which keeps equal ones in place.
  const features = STACKED_FEATURE_IDS.toReversed().sort((a, b) =>
    zOf(a) === zOf(b) ? 0 : zOf(a) - zOf(b),
  );

  let placed = 0;

  for (const layer of layers) {
    const under = features.filter((id) => zOf(id) <= (layer.z ?? 0)).length;

    out.push(...bandSlots(features.slice(placed, under)));

    placed = Math.max(placed, under);

    if (layer.kind === 'raster') {
      sources[layer.id] = {
        type: 'raster',
        tiles: layer.tiles,
        tileSize: layer.tileSize,
        // Never past `maxzoom`, or nothing would draw.
        ...(layer.minTileZoom && {
          minzoom: Math.min(layer.minTileZoom, layer.maxzoom),
        }),
        maxzoom: layer.maxzoom,
      };

      const minzoom = rasterMinZoomOf(layer.minZoom);

      // Smooth where the last level's tiles are enlarged, which nearest would
      // draw as blocks, and on the globe until it is flat.
      const nearestTo = toMaplibreZoom(
        layer.maxzoom - Math.log2(256 / layer.tileSize) + 0.5,
        offset,
      );

      out.push({
        id: layer.id,
        type: 'raster',
        source: layer.id,
        ...(minzoom !== undefined && { minzoom }),
        paint: {
          'raster-opacity': layer.opacity,
          'raster-resampling':
            resampling === 'linear' || (globe && nearestTo <= globeFlatFrom)
              ? 'linear'
              : [
                  'step',
                  ['zoom'],
                  ...(globe
                    ? (['linear', globeFlatFrom, 'nearest'] as const)
                    : (['nearest'] as const)),
                  nearestTo,
                  'linear',
                ],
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

    // Built apart and added whole: a style that fails here (a custom map's,
    // say) is left out rather than taking the map down with it.
    try {
      const parts = vectorStyleParts(style, layer, sprites, {
        minZoom: minZoomOf(layer.minZoom),
        labels,
        featureScale,
      });

      Object.assign(sources, parts.sources);

      hasGlyphs ||= parts.hasGlyphs;

      sprites.push(...parts.sprites);

      out.push(...parts.layers);
    } catch (err) {
      console.error(`style ${layer.url}:`, err);
    }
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
    layers: [
      ...out,
      ...bandSlots(features.slice(placed)),
      ...topSlots(features),
    ],
    ...(terrain?.on && {
      terrain: {
        source: terrainSource(terrain.model),
        exaggeration: terrain.exaggeration,
      },
    }),
    // Always given, so turning it off is a change the diff applies.
    projection: {
      type: globe
        ? [
            'interpolate',
            ['linear'],
            ['zoom'],
            globeFlatFrom - 1,
            'vertical-perspective',
            globeFlatFrom,
            'mercator',
          ]
        : 'mercator',
    },
    sky: SKY,
  };
}
