import type { LayerInstance } from '@features/map/model/selectors.js';
import { forcedTileScale } from '@features/map/tileScale.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { resolveLayerOpacity } from '@shared/mapDefinitions.js';
import {
  pickTileScale,
  tileSubdomains,
  withTileScale,
} from '@shared/tileUrl.js';

export type RasterLayerSpec = {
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
 * The plain tile layers of what is drawn, bottom first. Premium tiles and a
 * layer's detail over coverage are left out for now, and presets, offline maps,
 * servers without CORS and every other technology wholly.
 */
export function rasterLayers(
  instances: LayerInstance[],
  mapById: Readonly<Record<string, MapRef>>,
  options: RasterOptions,
): RasterLayerSpec[] {
  const { dpr, effectiveDpr, featureScale, canPreview, overlayZIndex } =
    options;

  const layers = instances.flatMap((inst): [number, RasterLayerSpec][] => {
    const ref = mapById[inst.type];

    if (inst.preset || !ref || ref.origin === 'cached') {
      return [];
    }

    const { def } = ref;

    if (
      def?.technology !== 'tile' ||
      ('layerPreview' in def && def.layerPreview && !canPreview) ||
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

    return [
      [
        // Stacked as Leaflet stacks them: bases under every overlay.
        def.layer === 'base' ? 0 : (overlayZIndex[inst.key] ?? 1),
        {
          id: inst.key,
          tiles,
          scheme: def.tms || tms ? 'tms' : 'xyz',
          tileSize: isHdpi ? 128 : 256 * layerFeatureScale,
          minZoom: def.minZoom,
          maxzoom: Math.min(
            def.maxNativeZoom ?? 22,
            premiumFromZoom === undefined ? Infinity : premiumFromZoom - 1,
          ),
          opacity: resolveLayerOpacity(def, inst.setup.opacity),
        },
      ],
    ];
  });

  return layers.toSorted(([a], [b]) => a - b).map(([, layer]) => layer);
}
