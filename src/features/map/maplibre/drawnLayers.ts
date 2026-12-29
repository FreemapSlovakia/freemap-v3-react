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
  withElevationModel,
} from '@features/map/model/layerSetup.js';
import {
  type LayerKinds,
  type MapPreset,
  presetItem,
} from '@features/map/model/mapPreset.js';
import type { LayerInstance } from '@features/map/model/selectors.js';
import {
  drawnMinZoom,
  forcedTileScale,
  wholeFeatureScale,
} from '@features/map/tileScale.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import type { Shading } from '@features/parameterizedShading/model/Shading.js';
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
import { mapIndexById } from '@shared/mapLibrary/mapIndex.js';
import {
  isDenseScreen,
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
  /** CSS pixels a tile covers. */
  tileSize: number;
  /** The store's zoom the layer shows from. */
  minZoom: number | undefined;
  /** The deepest tile zoom, as the URL counts it. */
  /** The lowest tile level there is, where known; a WMS has any. */
  minTileZoom?: number | undefined;
  maxzoom: number;
  opacity: number;
  /** The map type its tiles name their datasets for, in the credit. */
  attribution?: string;
  /** A WMS map's type, its tiles' outcomes told under the layer's id. */
  wms?: string;
  /** Shaded in the browser by this, which the map hands the tile protocol. */
  shading?: Shading;
  /**
   * From this tile zoom up all but the teaser quarter are marked as premium's,
   * where `coverageUrl`'s coverage, if any, has data.
   */
  locked?: { fromZoom: number; coverageUrl?: string };
};

/** A MapLibre style, its sources and layers drawn among the others. */
export type VectorLayerSpec = {
  kind: 'vector';
  id: string;
  /** The map drawn, by its type. */
  type: string;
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

export type DrawnLayer = (
  | RasterLayerSpec
  | VectorLayerSpec
  | ColorLayerSpec
  | ImageLayerSpec
) & {
  /** Where it stacks among the maps and features: 0, the default, for a base. */
  z?: number;
};

/** The drawing preferences and the state the maps are drawn by. */
export type RasterOptions = {
  dpr: number;
  /** The density raster tiles are fetched for; see `tileDensity`. */
  effectiveDpr: number;
  /** As `rasterFeatureScale` gives it. */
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
  /** The radar frames built, each its own source; see `RadarLayer`. */
  radarFrames?: RadarPoolFrame[];
  /** Shading maps drawn in the browser rather than by the terrain service. */
  browserShading?: boolean;
};

/**
 * The app's tile template at a scale and density, one URL per `{s}` host; the
 * tile protocol fills the rest.
 */
export function tileTemplates(
  url: string,
  subdomains: string | string[] | undefined,
  scale: number,
  density: number,
): string[] {
  // The template's retina suffix, in our spelling or MapLibre's.
  const retina = density > 1 ? '@2x' : '';

  const template = withTileScale(url, scale)
    .replaceAll('{r}', retina)
    .replaceAll('{ratio}', retina);

  return template.includes('{s}')
    ? tileSubdomains(subdomains).map((s) => template.replaceAll('{s}', s))
    : [template];
}

// The deepest zoom fetched.
const maxzoomOf = (maxNativeZoom: number | undefined) => maxNativeZoom ?? 22;

/**
 * A layer's premium zooms: a premium account's token sent to a server gating
 * them; else all but the teaser quarter are the deepest free tiles enlarged and
 * marked. An overlay's are unmarked, as marks would cover the map under it.
 * `coverageUrl`: a detail's.
 */
function premiumTiles(
  url: string,
  fromZoom: number | undefined,
  { premium, premiumOnlyText = '' }: RasterOptions,
  { layer }: Pick<LayerDef, 'layer'>,
  coverageUrl?: string,
): {
  premium?: ProtocolTileOptions['premium'];
  locked?: RasterLayerSpec['locked'];
} {
  if (fromZoom === undefined) {
    return {};
  }

  if (premium) {
    return gatesPremiumTiles(url) ? { premium: { fromZoom, token: true } } : {};
  }

  if (layer === 'overlay') {
    return { premium: { fromZoom, locked: {} } };
  }

  return {
    premium: {
      fromZoom,
      locked: {
        text: premiumOnlyText,
        masked: coverageUrl !== undefined,
      },
    },
    locked: { fromZoom, ...(coverageUrl !== undefined && { coverageUrl }) },
  };
}

/**
 * A tile map's layers: its own tiles, and its detail over them.
 * `terrain`: the terrain service's, which follow the display's density alone and
 * name their datasets by its dictionary; with `shading`, elevation tiles shaded
 * in the browser.
 */
function tileLayers(
  def: LayerDef & { technology: 'tile' },
  inst: LayerInstance,
  opacity: number,
  options: RasterOptions,
  {
    fixedScale,
    terrain = false,
    shading,
  }: {
    fixedScale?: number | undefined;
    terrain?: boolean;
    shading?: Shading | undefined;
  },
): DrawnLayer[] {
  const { dpr, effectiveDpr, featureScale } = options;

  const premiumFromZoom =
    'premiumFromZoom' in def ? def.premiumFromZoom : undefined;

  // A dense screen gets the next zoom's tiles at half size, the URL's zoom
  // following on its own as MapLibre counts it by tile size.
  const isHdpi = Boolean(def.scaleWithDpi) && isDenseScreen(effectiveDpr);

  const layerFeatureScale = isHdpi || terrain ? 1 : featureScale;

  const scale =
    forcedTileScale({
      ...options,
      extraScales: def.extraScales,
      fixedScale,
      featureScale: layerFeatureScale,
    }) ?? pickTileScale(def.extraScales, dpr);

  const tiles = tileTemplates(def.url, def.subdomains, scale, effectiveDpr);

  const tileSize = isHdpi ? 128 : 256 * wholeFeatureScale(layerFeatureScale);

  // A TMS map's rows as `{-y}`, which the protocol fills, so MapLibre, the
  // coverage and the credit's tile keys count rows from the north.
  const protocolTemplates = def.tms
    ? tiles.map((t) => t.replaceAll('{y}', '{-y}'))
    : tiles;

  // A catalog map whose server is known to send no CORS, which WebGL needs,
  // through the API's proxy.
  const catalogProxy =
    def.cors === false
      ? wmsProxyOf({
          type: def.type,
          ...('source' in def &&
            typeof def.source === 'string' && { source: def.source }),
          proxy: true,
        })
      : undefined;

  const proxy = catalogProxy && { ...catalogProxy, tile: true, scale };

  // MapLibre can't draw tiles served without CORS.
  if (def.cors === false && !proxy && !terrain) {
    return [];
  }

  // The renderer and the terrain service name the datasets each tile drew,
  // which the credit lists.
  const attribution = terrain || reportsTileCodes(def) ? inst.type : undefined;

  const detail = 'detail' in def ? def.detail : undefined;

  const { premium, locked } = premiumTiles(
    def.url,
    premiumFromZoom,
    options,
    def,
  );

  // Through the protocol always, which alone sets a Referer and marks the tile
  // for the browse cache.
  const own: RasterLayerSpec = {
    kind: 'raster',
    id: inst.key,
    tiles: protocolTiles(protocolTemplates, {
      attribution,
      proxy,
      browsed: true,
      // Skipped where the detail covers the tile whole.
      ...(detail && {
        coverage: { url: detail.coverageUrl, skip: 'full' },
      }),
      premium,
      ...(shading && { shading: inst.key }),
      ...('overzoomOnError' in def && {
        overzoom: def.overzoomOnError,
      }),
    }),
    tileSize,
    minZoom: drawnMinZoom(def, layerFeatureScale, effectiveDpr),
    // A custom map's is where its user wants it shown from, not what it has.
    minTileZoom: mapIndexById[def.type] && def.minZoom,
    maxzoom: maxzoomOf(def.maxNativeZoom),
    opacity,
    attribution,
    ...(shading && { shading }),
    ...(locked && { locked }),
  };

  if (!detail) {
    return [own];
  }

  const detailPremium = premiumTiles(
    detail.url,
    detail.premiumFromZoom,
    options,
    def,
    detail.coverageUrl,
  );

  // Sharper tiles over the layer's own, transparent where they have no data,
  // skipped where they have nothing; where a detail tile fails over a skipped
  // own one, the own one is fetched instead.
  return [
    own,
    {
      ...own,
      id: `${inst.key}/detail`,
      tiles: protocolTiles(
        tileTemplates(detail.url, undefined, 1, effectiveDpr),
        {
          browsed: true,
          coverage: {
            url: detail.coverageUrl,
            skip: 'none',
            // Not through the own layer's proxy, so not for a proxied one.
            ...(!proxy &&
              protocolTemplates[0] !== undefined && {
                fallback: {
                  template: protocolTemplates[0],
                  maxZoom: own.maxzoom,
                },
              }),
          },
          premium: detailPremium.premium,
        },
      ),
      maxzoom: maxzoomOf(detail.maxNativeZoom),
      attribution: undefined,
      shading: undefined,
      locked: detailPremium.locked,
    },
  ];
}

/**
 * A WMS map's layer: the API's cached tiles where it keeps them, else the
 * service's own GetMap per tile, through the API's proxy where the page can't
 * reach it. A map that isn't `tiled` is drawn as tiles too.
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

  const hdpi = isDenseScreen(effectiveDpr / wholeFeatureScale(featureScale));

  const proxy = wmsProxyOf(def);

  if (def.tileCache && proxy && wmsLayers.length) {
    return {
      kind: 'raster',
      id: inst.key,
      tiles: protocolTiles(
        [wmsCachedTileUrl(proxy.type, wmsLayers, def.tileClasses)],
        { tag: inst.key },
      ),
      wms: inst.type,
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

  const template = `${base}${base.includes('?') ? '&' : '?'}${query}&BBOX={bbox}`;

  return {
    kind: 'raster',
    id: inst.key,
    // WebGL takes no image without CORS, which a catalog map gets by the
    // proxy; another one is asked directly.
    tiles: protocolTiles([template], { proxy, tag: inst.key }),
    wms: inst.type,
    tileSize: 256,
    minZoom: def.minZoom,
    maxzoom: maxzoomOf(def.maxNativeZoom),
    opacity,
  };
}

/**
 * The maps drawn, bottom first: bases under
 * every overlay, a preset's layers in its place, a layer's detail over its own
 * tiles. Servers without CORS (but catalog maps) and the gallery and data
 * layers are left out; shading is the server's.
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
    browserShading = false,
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
      // An offline map: online it wears its source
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
    // stable); its opacity fades each one separately.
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
            type: inst.type,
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

      case 'parametricShading': {
        const shading = inst.setup.shading ?? DEFAULT_SHADING;

        // On the server, tiles of the applied shading, drafts unseen; in the
        // browser, the elevation tiles, shaded as edited.
        return at(
          tileLayers(
            {
              ...def,
              technology: 'tile',
              url: browserShading
                ? withElevationModel(def.url, inst.setup.elevationModel)
                : serverShadingUrl(
                    shading,
                    undefined,
                    elevationModelPrefix(inst.setup.elevationModel),
                  ),
            },
            inst,
            opacity,
            options,
            {
              terrain: true,
              shading: browserShading ? shading : undefined,
            },
          ),
        );
      }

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
            // @2x renders shown at 256 CSS px.
            tileSize: 256,
            minZoom: frame.minZoom,
            maxzoom: frame.maxZoom,
            opacity: frame.shown ? opacity : 0,
          })),
        );

      case 'tile':
        return at(tileLayers(def, inst, opacity, options, { fixedScale }));

      default:
        return [];
    }
  });

  // MapLibre picks the tile zoom by its own zoom, which `zoomGridOffset` shifts
  // by this much: tiles larger by the same keep the store's zoom deciding. A bit
  // under, so that float error doesn't round a half step down.
  const stretch =
    options.featureScale / wholeFeatureScale(options.featureScale);

  const tileStretch = stretch === 1 ? 1 : stretch * (1 - 1e-6);

  return layers
    .toSorted(([a], [b]) => a - b)
    .map(([z, layer]) => ({
      ...layer,
      ...(layer.kind === 'raster' && {
        tileSize: layer.tileSize * tileStretch,
      }),
      ...(z && { z }),
    }));
}
