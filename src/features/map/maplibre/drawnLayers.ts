import { getCachedTileScale } from '@features/cachedMaps/cachedTileMaps.js';
import { toCachedLayerUrl } from '@features/cachedMaps/cachedTileUrl.js';
import {
  drawnEnvelope,
  fetchesMissing,
} from '@features/cachedMaps/sourceLayer.js';
import { withMemberKind } from '@features/map/model/layerKind.js';
import {
  DEFAULT_SHADING,
  elevationModelPrefix,
} from '@features/map/model/layerSetup.js';
import {
  type LayerKinds,
  type MapPreset,
  presetItem,
} from '@features/map/model/mapPreset.js';
import type { LayerInstance } from '@features/map/model/selectors.js';
import { forcedTileScale } from '@features/map/tileScale.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { colorToHexa } from '@features/parameterizedShading/model/Shading.js';
import type { RadarPoolFrame } from '@features/weatherRadar/radarPool.js';
import {
  type CustomLayerDef,
  gatesPremiumTiles,
  type IntegratedLayerDef,
  type LayerDef,
  reportsTileCodes,
  resolveLayerOpacity,
  serverShadingUrl,
} from '@shared/mapDefinitions.js';
import {
  pickTileScale,
  tileSubdomains,
  withTileScale,
} from '@shared/tileUrl.js';
import { wmsBaseUrl, wmsCachedTileUrl, wmsProxyOf } from '@shared/wms.js';
import { type ProtocolTileOptions, protocolTiles } from './protocolTiles.js';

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
  /** The map type its tiles name their datasets for, in the credit. */
  attribution?: string;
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

/** One colour over everything under it. */
export type ColorLayerSpec = {
  kind: 'color';
  id: string;
  /** `#rrggbbaa`. */
  color: string;
  /** The store's zoom the layer shows from. */
  minZoom: number | undefined;
  opacity: number;
};

/** One image stretched between its corners, as the viewshed. */
export type ImageLayerSpec = {
  kind: 'image';
  id: string;
  url: string;
  /** `[west, south, east, north]`. */
  bounds: [number, number, number, number];
  opacity: number;
};

export type DrawnLayer =
  | RasterLayerSpec
  | VectorLayerSpec
  | ColorLayerSpec
  | ImageLayerSpec;

/** The drawing preferences and the state the maps are drawn by. */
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
  /** Where each overlay stacks, by its item; see `overlayZIndexSelector`. */
  overlayZIndex: Readonly<Record<string, number>>;
  presetById?: Readonly<Record<string, MapPreset>>;
  /** A preset's kind, by its id; see `presetKindsSelector`. */
  presetKinds?: Readonly<Record<string, 'base' | 'overlay'>>;
  nativeKinds?: LayerKinds;
  /** For an offline map, whether its source may fill in what wasn't downloaded. */
  online?: boolean;
  customLayerDefs?: CustomLayerDef[];
  integratedLayerDefMap?: Readonly<Record<string, IntegratedLayerDef>>;
  /** The finished viewshed render's image, if any. */
  viewshedImage?: Pick<ImageLayerSpec, 'url' | 'bounds'> | null;
  /** The user may see premium zooms; see `premiumTiles`. */
  premium?: boolean;
  /** What a premium zoom's tile says to anyone else. */
  premiumOnlyText?: string;
  /** The radar frames built, each its own source; see `MaplibreRadarLayer`. */
  radarFrames?: RadarPoolFrame[];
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

// The deepest zoom fetched; one through the network directly, not the
// protocol, stops at the free zooms, as nothing would send its token.
const maxzoomOf = (maxNativeZoom: number | undefined, fromZoom?: number) =>
  Math.min(
    maxNativeZoom ?? 22,
    fromZoom === undefined ? Infinity : fromZoom - 1,
  );

/**
 * A layer's premium zooms through the protocol: a premium account's token sent
 * to a server gating them, else all but the teaser quarter a placeholder, as
 * Leaflet's `ScaledTileLayer`.
 */
function premiumTiles(
  url: string,
  fromZoom: number | undefined,
  { premium, premiumOnlyText = '' }: RasterOptions,
  opaque = false,
): ProtocolTileOptions['premium'] {
  if (fromZoom === undefined) {
    return undefined;
  }

  return premium
    ? gatesPremiumTiles(url)
      ? { fromZoom, token: true }
      : undefined
    : { fromZoom, placeholder: { text: premiumOnlyText, opaque } };
}

/**
 * A tile map's layers: its own tiles, and its detail over them.
 * `serverShading`: the terrain service's shading, which follows the display's
 * density alone and names its datasets by that service's dictionary.
 */
function tileLayers(
  def: LayerDef & { technology: 'tile' },
  inst: LayerInstance,
  opacity: number,
  options: RasterOptions,
  fixedScale: number | undefined,
  serverShading = false,
): DrawnLayer[] {
  const { dpr, effectiveDpr, featureScale } = options;

  const premiumFromZoom =
    'premiumFromZoom' in def ? def.premiumFromZoom : undefined;

  // A dense screen gets the next zoom's tiles at half size, the URL's zoom
  // following on its own as MapLibre counts it by tile size.
  const isHdpi = Boolean(def.scaleWithDpi) && effectiveDpr > 1.4;

  const layerFeatureScale = isHdpi || serverShading ? 1 : featureScale;

  const scale =
    forcedTileScale({
      ...options,
      extraScales: def.extraScales,
      fixedScale,
      featureScale: layerFeatureScale,
    }) ?? pickTileScale(def.extraScales, dpr);

  const { tiles, tms } = toMaplibreTiles(
    def.url,
    def.subdomains,
    scale,
    effectiveDpr,
  );

  const tileSize = isHdpi ? 128 : 256 * layerFeatureScale;

  const scheme = def.tms || tms ? 'tms' : 'xyz';

  // A TMS layer counts rows from the south, the coverage and the tile keys of
  // the credit from the north, so it goes to the network directly.
  const viaProtocol = scheme === 'xyz';

  // A catalog map whose server is known to send no CORS, which WebGL needs,
  // through the API's proxy; the rest load natively, not tile by tile in JS.
  // TODO proxied tiles come at the server's default scale, not `extraScales`'.
  const catalogProxy =
    viaProtocol && def.cors === false
      ? wmsProxyOf({
          type: def.type,
          ...('source' in def &&
            typeof def.source === 'string' && { source: def.source }),
          proxy: true,
        })
      : undefined;

  const proxy = catalogProxy && { ...catalogProxy, tile: true };

  // Leaflet falls back to a plain <img>; nothing would draw this here.
  if (def.cors === false && !proxy && !serverShading) {
    return [];
  }

  // The renderer and the terrain service name the datasets each tile drew,
  // which the credit lists.
  const attribution =
    viaProtocol && (serverShading || reportsTileCodes(def))
      ? inst.type
      : undefined;

  const detail = 'detail' in def ? def.detail : undefined;

  const premium = viaProtocol
    ? premiumTiles(def.url, premiumFromZoom, options)
    : undefined;

  const own: RasterLayerSpec = {
    kind: 'raster',
    id: inst.key,
    tiles:
      viaProtocol && (attribution || detail || premium || proxy)
        ? protocolTiles(tiles, {
            attribution,
            proxy,
            // Skipped where the detail covers the tile whole.
            ...(detail && {
              coverage: { url: detail.coverageUrl, skip: 'full' },
            }),
            premium,
          })
        : tiles,
    scheme,
    tileSize,
    minZoom: def.minZoom,
    maxzoom: viaProtocol
      ? maxzoomOf(def.maxNativeZoom)
      : maxzoomOf(def.maxNativeZoom, premiumFromZoom),
    opacity,
    attribution,
  };

  if (!detail) {
    return [own];
  }

  // Sharper tiles over the layer's own, transparent where they have no data,
  // skipped where they have nothing; where a detail tile fails over a skipped
  // own one, the own one is fetched instead.
  return [
    own,
    {
      ...own,
      id: `${inst.key}/detail`,
      tiles: protocolTiles(
        toMaplibreTiles(detail.url, undefined, 1, effectiveDpr).tiles,
        {
          coverage: {
            url: detail.coverageUrl,
            skip: 'none',
            // Not through the own layer's proxy, so not for a proxied one.
            ...(viaProtocol &&
              !proxy &&
              tiles[0] !== undefined && {
                fallback: { template: tiles[0], maxZoom: own.maxzoom },
              }),
          },
          premium: premiumTiles(
            detail.url,
            detail.premiumFromZoom,
            options,
            true,
          ),
        },
      ),
      scheme: 'xyz',
      maxzoom: maxzoomOf(detail.maxNativeZoom),
      attribution: undefined,
    },
  ];
}

/**
 * A WMS map's layer: the API's cached tiles where it keeps them, else the
 * service's own GetMap per tile, through the API's proxy where the page can't
 * reach it. One image per view, as Leaflet draws a map that isn't `tiled`, is
 * tiles here too.
 */
function wmsLayer(
  def: LayerDef & { technology: 'wms' },
  inst: LayerInstance,
  opacity: number,
  { effectiveDpr, featureScale }: RasterOptions,
): RasterLayerSpec | undefined {
  // As ticked in its setup, else the map's own; nothing ticked draws nothing.
  // A map naming none of its own goes by its URL's `LAYERS`.
  const picked = inst.setup.wmsLayers;

  if (picked?.length === 0) {
    return undefined;
  }

  const wmsLayers = picked ?? def.layers;

  const hdpi = effectiveDpr / featureScale > 1.4;

  const proxy = wmsProxyOf(def);

  if (def.tileCache && proxy && wmsLayers.length) {
    return {
      kind: 'raster',
      id: inst.key,
      tiles: [wmsCachedTileUrl(proxy.type, wmsLayers, def.tileClasses)],
      scheme: 'xyz',
      tileSize: hdpi ? 128 : 256,
      minZoom: def.minZoom,
      // The API serves them up to zoom 14.
      maxzoom: Math.min(def.maxNativeZoom ?? Infinity, 14),
      opacity,
    };
  }

  const overlay = def.layer === 'overlay';

  const size = hdpi ? 512 : 256;

  // Its `LAYERS` stays when none are picked, as nothing else names them.
  const base = wmsBaseUrl(def.url, wmsLayers.length ? ['layers'] : []);

  const query = new URLSearchParams({
    SERVICE: 'WMS',
    REQUEST: 'GetMap',
    VERSION: '1.3.0',
    ...(wmsLayers.length && { LAYERS: wmsLayers.join(',') }),
    STYLES: '',
    FORMAT: overlay ? 'image/png' : 'image/jpeg',
    TRANSPARENT: String(overlay),
    CRS: 'EPSG:3857',
    WIDTH: String(size),
    HEIGHT: String(size),
  });

  const template = `${base}${base.includes('?') ? '&' : '?'}${query}&BBOX={bbox-epsg-3857}`;

  return {
    kind: 'raster',
    id: inst.key,
    // WebGL takes no image without CORS, which a catalog map gets by the
    // proxy; another one is asked directly.
    tiles: proxy ? protocolTiles([template], { proxy }) : [template],
    scheme: 'xyz',
    tileSize: 256,
    minZoom: def.minZoom,
    maxzoom: def.maxNativeZoom ?? 22,
    opacity,
  };
}

/**
 * The maps drawn, bottom first, stacked as Leaflet stacks them: bases under
 * every overlay, a preset's layers in its place, a layer's detail over its own
 * tiles. Premium tiles past the free zooms, servers without CORS (but catalog
 * WMS) and the gallery and data layers are left out for now;
 * shading is the server's.
 */
export function drawnLayers(
  instances: LayerInstance[],
  mapById: Readonly<Record<string, MapRef>>,
  options: RasterOptions,
): DrawnLayer[] {
  const {
    canPreview,
    overlayZIndex,
    presetById = {},
    presetKinds = {},
    nativeKinds,
    online = true,
    customLayerDefs = [],
    integratedLayerDefMap = {},
    viewshedImage,
    radarFrames = [],
  } = options;

  const layers = instances.flatMap((inst): [number, DrawnLayer][] => {
    const ref = mapById[inst.type];

    if (!ref) {
      return [];
    }

    let def: LayerDef;

    let fixedScale: number | undefined;

    if (ref.origin === 'library') {
      // A body still loading is drawn once it arrives.
      if (!ref.def || (ref.def.layerPreview && !canPreview)) {
        return [];
      }

      def = ref.def;
    } else if (ref.origin === 'custom') {
      def = ref.def;
    } else {
      // An offline map, as `Layers.tsx` draws it: online it wears its source
      // layer's zoom range and premium gate, the service worker fetching what
      // wasn't downloaded; offline only what was.
      const cm = ref.def;

      const source = mapById[cm.sourceType];

      // Without its source's envelope the network fallback would skip the
      // premium gate, so wait for a library source still loading.
      if (
        fetchesMissing(cm, online) &&
        source?.origin === 'library' &&
        !source.def
      ) {
        return [];
      }

      def = {
        ...cm,
        url: toCachedLayerUrl(cm.url, cm.type),
        ...drawnEnvelope(cm, online, customLayerDefs, integratedLayerDefMap),
        // Same-origin, so readable whatever its source sends.
        cors: true,
      } as LayerDef;

      fixedScale = getCachedTileScale(cm);
    }

    // A preset's layer is of the kind its own setup says, not the map's.
    def = withMemberKind(def, inst.kind, nativeKinds?.get(def.type));

    const preset =
      inst.preset === undefined ? undefined : presetById[inst.preset];

    if (inst.preset !== undefined && !preset) {
      return [];
    }

    // A preset's layers stack in its place, in their order (the sort is
    // stable); its opacity fades each, where Leaflet fades its pane as one.
    const zIndex = preset
      ? presetKinds[preset.id] === 'overlay'
        ? (overlayZIndex[presetItem(preset.id)] ?? 1)
        : 0
      : def.layer === 'base'
        ? 0
        : (overlayZIndex[inst.key] ?? 1);

    const opacity =
      resolveLayerOpacity(def, inst.setup.opacity) * (preset?.opacity ?? 1);

    const at = (drawn: DrawnLayer[]) =>
      drawn.map((layer): [number, DrawnLayer] => [zIndex, layer]);

    switch (def.technology) {
      case 'maplibre':
        return at([
          {
            kind: 'vector',
            id: inst.key,
            url: def.url,
            minZoom: def.minZoom,
            opacity,
          },
        ]);

      case 'color':
        return at([
          {
            kind: 'color',
            id: inst.key,
            color: colorToHexa(inst.setup.color ?? def.color),
            minZoom: def.minZoom,
            opacity,
          },
        ]);

      case 'wms': {
        const layer = wmsLayer(def, inst, opacity, options);

        return layer ? at([layer]) : [];
      }

      case 'parametricShading':
        // Rendered on the server: tiles of the applied shading, drafts unseen.
        return at(
          tileLayers(
            {
              ...def,
              technology: 'tile',
              url: serverShadingUrl(
                inst.setup.shading ?? DEFAULT_SHADING,
                undefined,
                elevationModelPrefix(inst.setup.elevationModel),
              ),
            },
            inst,
            opacity,
            options,
            undefined,
            true,
          ),
        );

      case 'viewshed':
        return viewshedImage
          ? at([{ kind: 'image', id: inst.key, ...viewshedImage, opacity }])
          : [];

      case 'radar':
        // Only the radar on its own: its frames are polled for nothing else.
        if (inst.preset !== undefined) {
          return [];
        }

        // A frame's tiles keep loading while hidden, ready to be cross-faded to.
        return at(
          radarFrames.map((frame) => ({
            kind: 'raster',
            id: frame.id,
            tiles: frame.tiles,
            scheme: 'xyz',
            // @2x renders shown at 256 CSS px, as in Leaflet.
            tileSize: 256,
            minZoom: frame.minZoom,
            maxzoom: frame.maxZoom,
            opacity: frame.shown ? opacity : 0,
          })),
        );

      case 'tile':
        return at(tileLayers(def, inst, opacity, options, fixedScale));

      default:
        return [];
    }
  });

  return layers.toSorted(([a], [b]) => a - b).map(([, layer]) => layer);
}
