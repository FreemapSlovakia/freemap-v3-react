import type { LayerInstance } from '@features/map/model/selectors.js';
import { forcedTileScale } from '@features/map/tileScale.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { resolveLayerOpacity } from '@shared/mapDefinitions.js';
import {
  pickTileScale,
  tileSubdomains,
  withTileScale,
} from '@shared/tileUrl.js';
import { coverageTiles } from './coverageTiles.js';

export type RasterLayerSpec = {
  kind: 'raster';
  id: string;
  tiles: string[];
  scheme: 'xyz' | 'tms';
  /** CSS pixels a tile covers. */
  tileSize: number;
  /** The store's zoom the layer shows from. */
  minZoom: number | undefined;
  /** The deepest tile zoom, as the URL counts it. */
  maxzoom: number;
  opacity: number;
};

/** A MapLibre style, its sources and layers drawn among the others. */
export type VectorLayerSpec = {
  kind: 'vector';
  id: string;
  /** The style JSON's URL. */
  url: string;
  /** The store's zoom the layer shows from. */
  minZoom: number | undefined;
  opacity: number;
};

export type DrawnLayer = RasterLayerSpec | VectorLayerSpec;

/** The drawing preferences tile layers follow. */
export type RasterOptions = {
  dpr: number;
  /** The density raster tiles are fetched for; see `tileDensity`. */
  effectiveDpr: number;
  resolutionScale: number | null;
  featureScale: number;
  /** Pixel-exact where it applies, i.e. on a screen of fractional density. */
  pixelExact: boolean;
  /** The user may see maps still in preview. */
  canPreview: boolean;
  /** Where each overlay stacks, by its key; see `overlayZIndexSelector`. */
  overlayZIndex: Readonly<Record<string, number>>;
};

/**
 * A Leaflet tile template in MapLibre's spelling, one URL per `{s}` host, and
 * whether it counts rows from the south.
 */
export function toMaplibreTiles(
  url: string,
  subdomains: string | string[] | undefined,
  scale: number,
  density: number,
): { tiles: string[]; tms: boolean } {
  const template = withTileScale(url, scale)
    // MapLibre fills `{bbox-epsg-3857}` itself; `{bbox}` is our own token.
    .replaceAll('{bbox}', '{bbox-epsg-3857}')
    .replaceAll('{-y}', '{y}')
    // Leaflet's retina suffix.
    .replaceAll('{r}', density > 1 ? '@2x' : '');

  return {
    tiles: template.includes('{s}')
      ? tileSubdomains(subdomains).map((s) => template.replaceAll('{s}', s))
      : [template],
    tms: url.includes('{-y}'),
  };
}

/**
 * The tile and vector maps of what is drawn, bottom first, stacked as Leaflet
 * stacks them: bases under every overlay, a layer's detail over its own tiles.
 * Premium tiles are left out for now, and presets, offline maps, servers
 * without CORS and every other technology wholly.
 */
export function drawnLayers(
  instances: LayerInstance[],
  mapById: Readonly<Record<string, MapRef>>,
  options: RasterOptions,
): DrawnLayer[] {
  const { dpr, effectiveDpr, featureScale, canPreview, overlayZIndex } =
    options;

  const layers = instances.flatMap((inst): [number, DrawnLayer][] => {
    const ref = mapById[inst.type];

    if (inst.preset || !ref || ref.origin === 'cached' || !ref.def) {
      return [];
    }

    const { def } = ref;

    if ('layerPreview' in def && def.layerPreview && !canPreview) {
      return [];
    }

    const zIndex = def.layer === 'base' ? 0 : (overlayZIndex[inst.key] ?? 1);

    const opacity = resolveLayerOpacity(def, inst.setup.opacity);

    if (def.technology === 'maplibre') {
      return [
        [
          zIndex,
          {
            kind: 'vector',
            id: inst.key,
            url: def.url,
            minZoom: def.minZoom,
            opacity,
          },
        ],
      ];
    }

    if (
      def.technology !== 'tile' ||
      // WebGL takes no tile without CORS; Leaflet falls back to a plain <img>.
      def.cors === false
    ) {
      return [];
    }

    // Until premium tiles carry the token, only the free ones are fetched; the
    // deepest is drawn enlarged past them.
    const premiumFromZoom =
      'premiumFromZoom' in def ? def.premiumFromZoom : undefined;

    // A dense screen gets the next zoom's tiles at half size, the URL's zoom
    // following on its own as MapLibre counts it by tile size.
    const isHdpi = Boolean(def.scaleWithDpi) && effectiveDpr > 1.4;

    const layerFeatureScale = isHdpi ? 1 : featureScale;

    const scale =
      forcedTileScale({
        ...options,
        extraScales: def.extraScales,
        fixedScale: undefined,
        featureScale: layerFeatureScale,
      }) ?? pickTileScale(def.extraScales, dpr);

    const { tiles, tms } = toMaplibreTiles(
      def.url,
      def.subdomains,
      scale,
      effectiveDpr,
    );

    const tileSize = isHdpi ? 128 : 256 * layerFeatureScale;

    // The deepest zoom fetched: free tiles only, until premium ones carry the
    // token.
    const maxzoomOf = (maxNativeZoom: number | undefined, fromZoom?: number) =>
      Math.min(
        maxNativeZoom ?? 22,
        fromZoom === undefined ? Infinity : fromZoom - 1,
      );

    const own: RasterLayerSpec = {
      kind: 'raster',
      id: inst.key,
      tiles,
      scheme: def.tms || tms ? 'tms' : 'xyz',
      tileSize,
      minZoom: def.minZoom,
      maxzoom: maxzoomOf(def.maxNativeZoom, premiumFromZoom),
      opacity,
    };

    const detail = 'detail' in def ? def.detail : undefined;

    if (!detail) {
      return [[zIndex, own]];
    }

    // A TMS layer counts rows from the south, the coverage from the north, so
    // it is fetched whole.
    const skipsOwn = own.scheme === 'xyz';

    // Sharper tiles over the layer's own, transparent where they have no data;
    // each is skipped where the coverage says the other has the tile.
    return [
      [
        zIndex,
        skipsOwn
          ? {
              ...own,
              tiles: coverageTiles(own.tiles, detail.coverageUrl, 'full'),
            }
          : own,
      ],
      [
        zIndex,
        {
          ...own,
          id: `${inst.key}/detail`,
          tiles: coverageTiles(
            toMaplibreTiles(detail.url, undefined, 1, effectiveDpr).tiles,
            detail.coverageUrl,
            'none',
            skipsOwn && own.tiles[0] !== undefined
              ? { template: own.tiles[0], maxZoom: own.maxzoom }
              : undefined,
          ),
          scheme: 'xyz',
          maxzoom: maxzoomOf(detail.maxNativeZoom, detail.premiumFromZoom),
        },
      ],
    ];
  });

  return layers.toSorted(([a], [b]) => a - b).map(([, layer]) => layer);
}
