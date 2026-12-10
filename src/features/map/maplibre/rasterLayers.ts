import type { LayerInstance } from '@features/map/model/selectors.js';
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
  /** Tile zooms, as the URL counts them. */
  minzoom: number;
  maxzoom: number;
  opacity: number;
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
 * The plain tile layers of what is drawn, bottom first, at the given drawing
 * density. Presets, offline maps, premium tiles, detail over coverage, servers
 * without CORS and every other technology are left out for now.
 */
export function rasterLayers(
  instances: LayerInstance[],
  mapById: Readonly<Record<string, MapRef>>,
  density: number,
): RasterLayerSpec[] {
  return instances.flatMap((inst): RasterLayerSpec[] => {
    const ref = mapById[inst.type];

    if (inst.preset || !ref || ref.origin === 'cached') {
      return [];
    }

    const { def } = ref;

    if (
      def?.technology !== 'tile' ||
      ('premiumFromZoom' in def && def.premiumFromZoom !== undefined) ||
      ('detail' in def && def.detail) ||
      // WebGL takes no tile without CORS; Leaflet falls back to a plain <img>.
      def.cors === false
    ) {
      return [];
    }

    const { tiles, tms } = toMaplibreTiles(
      def.url,
      def.subdomains,
      pickTileScale(def.extraScales, density),
      density,
    );

    return [
      {
        id: inst.key,
        tiles,
        scheme: def.tms || tms ? 'tms' : 'xyz',
        minzoom: def.minZoom ?? 0,
        maxzoom: def.maxNativeZoom ?? 22,
        opacity: resolveLayerOpacity(def, inst.setup.opacity),
      },
    ];
  });
}
