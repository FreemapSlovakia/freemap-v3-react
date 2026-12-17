import { GALLERY_TILES_URL } from '@features/gallery/components/GalleryLayer.js';
import { isCompassTurning } from './overlays/dragState.js';
import '@app/maplibreWorker.js';
import type { RootState } from '@app/store/store.js';
import { noteMapMoved, replacingEntry } from '@app/url/urlUpdating.js';
import { hasRole } from '@features/auth/model/types.js';
import { setLowestZoom } from '@features/map/lowestZoom.js';
import { mapBackgroundStyle } from '@features/map/mapBackground.js';
import { mapRefocus, mapSetBounds } from '@features/map/model/actions.js';
import {
  layerInstancesSelector,
  resolvedCustomLayersSelector,
} from '@features/map/model/selectors.js';
import { effectiveZoomSnap } from '@features/map/model/zoomSnap.js';
import {
  duringProgrammaticMove,
  isProgrammaticMove,
} from '@features/map/moveOrigin.js';
import { rasterFeatureScale } from '@features/map/tileScale.js';
import {
  restingLowestZoom,
  snapZoom,
  tileDensity,
  zoomGridOffset,
} from '@features/map/zoomGrid.js';
import {
  integratedLayerDefMapSelector,
  mapByIdSelector,
  nativeKindsSelector,
  overlayZIndexSelector,
  presetByIdSelector,
  presetKindsSelector,
} from '@features/mapLibrary/model/selectors.js';
import { setBrowserShading } from '@features/parameterizedShading/renderer/shadingStore.js';
import { useShadingOnServer } from '@features/parameterizedShading/useShadingOnServer.js';
import { isPremium } from '@features/premium/premium.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { TERRAIN_TILES_URL } from '@shared/mapDefinitions.js';
import { setViewTiles } from '@shared/tileAttribution.js';
import {
  type MapEvent,
  Map as MaplibreGlMap,
  type MapRef,
  type MapStyleDataEvent,
  type ViewStateChangeEvent,
} from '@vis.gl/react-maplibre';
import {
  GPUInitializationError,
  type MapSourceDataEvent,
  type Map as RawMap,
} from 'maplibre-gl';
import {
  refreshPremiumTiles,
  usePremiumTileClick,
} from './premiumTileClick.js';
import { syncShadingLayers } from './shadingLayer.js';
// Imported for its side effect: answers the `fmtile://` tiles of `protocolTiles`.
import { setPremiumTileToken, setTilesTilted } from './tileProtocol.js';
import './glyphProtocol.js';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { getViewshedImageUrl } from '@features/viewshed/renderHolder.js';
import { useRadarPool } from '@features/weatherRadar/radarPool.js';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { useDispatch, useStore } from 'react-redux';
import type { Store } from 'redux';
import { type Bbox, setMapController } from '../mapController.js';
import { syncBrightnessLayer } from './brightnessLayer.js';
import { dragRotateOptions, effectiveDragRotation } from './dragRotate.js';
import { drawnLayers, type RasterLayerSpec } from './drawnLayers.js';
import { maplibreController, viewBounds } from './maplibreController.js';
import { buildMapStyle } from './mapStyle.js';
import { keepOverlays } from './overlays/keepOverlays.js';
import { Overlays } from './overlays/Overlays.js';
import { EASED } from './overlays/terrainRestyle.js';
import { attachSteppedWheelZoom } from './steppedWheelZoom.js';
import { useVectorStyles } from './useVectorStyles.js';
import { useWmsFailureToast } from './useWmsFailureToast.js';
import { drawnTileKeys, polygonsOverlap, tileKeysInView } from './viewTiles.js';
import {
  lowestStoreZoom,
  snapGestureZoom,
  toMaplibreZoom,
  toStoreZoom,
} from './zoom.js';

const EPSILON = 1e-9;

// Each 3D terrain model's tiles.
const TERRAIN_TILES = {
  dtm: [`${TERRAIN_TILES_URL}/terrarium/{z}/{x}/{y}`],
  'dsm-dtm': [`${TERRAIN_TILES_URL}/dsm-dtm/terrarium/{z}/{x}/{y}`],
};

// The terrain's deepest tiles (the finest source, Slovakia's DMR), and the
// deepest a request without a premium token gets real data for.
const TERRAIN_MAX_ZOOM = 18;

const TERRAIN_FREE_MAX_ZOOM = 15;

// A terrain tile's zoom, from its URL, whichever model's.
const TERRAIN_ZOOM = new RegExp(
  `^${TERRAIN_TILES_URL?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(?:[a-z-]+/)?terrarium/(\\d+)/`,
);

const RESIZE_SETTLE_MS = 200;

function setBounds(map: RawMap, dispatch: ReturnType<typeof useDispatch>) {
  dispatch(mapSetBounds(viewBounds(map)));
}

type View = {
  lat: number;
  lon: number;
  zoom: number;
  bearing: number;
  pitch: number;
};

// Within it, two angles in degrees are the same: past what a link keeps.
const ANGLE_EPSILON = 0.05;

/** Whether the map is over the view's place, at its zoom. */
function isOver(map: RawMap, view: View, offset: number): boolean {
  const { lat, lng } = map.getCenter().wrap();

  return (
    Math.abs(lat - view.lat) <= EPSILON &&
    Math.abs(lng - view.lon) <= EPSILON &&
    Math.abs(toStoreZoom(map.getZoom(), offset) - view.zoom) <= EPSILON
  );
}

/** Whether the map is turned and tilted as the view. */
function isOriented(map: RawMap, view: View): boolean {
  const turn = Math.abs(map.getBearing() - view.bearing) % 360;

  return (
    Math.min(turn, 360 - turn) <= ANGLE_EPSILON &&
    Math.abs(map.getPitch() - view.pitch) <= ANGLE_EPSILON
  );
}

/** The map's view as the store holds it. */
function viewOf(map: RawMap, offset: number): View {
  const { lat, lng } = map.getCenter().wrap();

  return {
    lat,
    lon: lng,
    zoom: toStoreZoom(map.getZoom(), offset),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

/**
 * Moves the map to the store's view, or where `keep` says the store's center or
 * zoom didn't change, to the map's own: gliding, the map is ahead of the store,
 * which would throw it back.
 */
function showView(
  map: RawMap,
  stored: View,
  offset: number,
  dispatch: ReturnType<typeof useDispatch>,
  keep?: { center: boolean; zoom: boolean },
) {
  const live = viewOf(map, offset);

  const view = {
    ...stored,
    ...(keep?.center && { lat: live.lat, lon: live.lon }),
    ...(keep?.zoom && { zoom: live.zoom }),
  };

  const over = isOver(map, view, offset);

  if (over && isOriented(map, view)) {
    return;
  }

  // MapLibre clamps the zoom, the latitude and the pitch and wraps the
  // longitude, and a `moveend` fired during the call is skipped: tell the store
  // where the map landed.
  const sync = () => {
    if (!isOver(map, stored, offset) || !isOriented(map, stored)) {
      // No step of its own: it corrects the view just asked for.
      replacingEntry(() => dispatch(mapRefocus(viewOf(map, offset))));
    }
  };

  // Only turned or tilted (the compass, the 3D toggle): eased, the ease's own
  // `moveend` telling the store where it ended, a tilt past `maxPitch` clamped.
  if (over) {
    duringProgrammaticMove(() =>
      map.easeTo({ bearing: view.bearing, pitch: view.pitch }),
    );

    // Reduced motion ends the ease at once.
    if (!map.isMoving()) {
      sync();
    }

    return;
  }

  duringProgrammaticMove(() =>
    map.jumpTo({
      center: [view.lon, view.lat],
      zoom: toMaplibreZoom(view.zoom, offset),
      bearing: view.bearing,
      pitch: view.pitch,
    }),
  );

  sync();
}

/** Pixel-exact where it applies: on a screen of fractional density. */
function isPixelExact(pixelExact: boolean, dpr: number) {
  return pixelExact && zoomGridOffset(true, dpr) !== 0;
}

/**
 * The zoom offset now, read from the store where an effect or a handler can't
 * wait for a render.
 */
function offsetNow(store: Store<RootState>): number {
  const ratio = window.devicePixelRatio || 1;

  return isPixelExact(store.getState().map.pixelExact, ratio)
    ? zoomGridOffset(true, ratio)
    : 0;
}

/** The map, drawn by MapLibre. */
export default function MapView(): ReactElement {
  const ref = useRef<MapRef>(null);

  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const lat = useAppSelector((state) => state.map.lat);

  const lon = useAppSelector((state) => state.map.lon);

  const zoom = useAppSelector((state) => state.map.zoom);

  const bearing = useAppSelector((state) => state.map.bearing);

  const pitch = useAppSelector((state) => state.map.pitch);

  const maxZoom = useAppSelector((state) => state.map.maxZoom);

  const dragRotation = useAppSelector((state) =>
    effectiveDragRotation(state.map),
  );

  const resolutionScale = useAppSelector((state) => state.map.resolutionScale);

  const featureScale = useAppSelector((state) => state.map.featureScale);

  const rasterScale = rasterFeatureScale(featureScale);

  const brightness = useAppSelector((state) => state.map.brightness);

  const backgroundColor = useAppSelector((state) => state.map.backgroundColor);

  const checkerboard = useAppSelector(
    (state) => state.map.backgroundCheckerboard,
  );

  const instances = useAppSelector(layerInstancesSelector);

  const mapById = useAppSelector(mapByIdSelector);

  const dpr = useDevicePixelRatio();

  const pixelExact = isPixelExact(
    useAppSelector((state) => state.map.pixelExact),
    dpr,
  );

  // MapLibre's zoom sits this far off whole levels, so that a tile level is
  // drawn one tile pixel per device pixel.
  const offset = pixelExact ? zoomGridOffset(true, dpr) : 0;

  const currentOffset = () => offsetNow(store);

  const canPreview = useAppSelector((state) =>
    hasRole(state.auth.user, 'layerPreview'),
  );

  const overlayZIndex = useAppSelector(overlayZIndexSelector);

  const presetById = useAppSelector(presetByIdSelector);

  const presetKinds = useAppSelector(presetKindsSelector);

  const nativeKinds = useAppSelector(nativeKindsSelector);

  const customLayerDefs = useAppSelector(resolvedCustomLayersSelector);

  const integratedLayerDefMap = useAppSelector(integratedLayerDefMapSelector);

  const online = useOnline();

  const premiumToken = useAppSelector((state) =>
    isPremium(state.auth.user) ? (state.auth.user?.authToken ?? null) : null,
  );

  const premium = premiumToken !== null;

  // Before the tiles that send it are asked for: those URLs change with it.
  setPremiumTileToken(premiumToken);

  const premiumOnlyText = usePremiumMessages()?.moreDetailOnly;

  // Tilted by gesture or the compass, live: the store has it only as a move
  // ends, and the relief must come as a tilt starts, not after it.
  const [tilted, setTilted] = useState(() => store.getState().map.pitch > 0);

  const viewshedRender = useAppSelector((state) => state.viewshed.render);

  // The image is the holder's, swapped together with the render.
  const viewshedImage = useMemo(() => {
    const url = viewshedRender && getViewshedImageUrl();

    return url && viewshedRender
      ? { url, bounds: viewshedRender.bounds }
      : null;
  }, [viewshedRender]);

  const radarFrames = useRadarPool();

  const browserShading = !useShadingOnServer();

  const layers = useMemo(
    () =>
      drawnLayers(instances, mapById, {
        dpr,
        effectiveDpr: tileDensity(pixelExact, resolutionScale, dpr),
        resolutionScale,
        featureScale: rasterScale,
        pixelExact,
        canPreview,
        overlayZIndex,
        presetById,
        presetKinds,
        nativeKinds,
        online,
        customLayerDefs,
        integratedLayerDefMap,
        viewshedImage,
        radarFrames,
        premium,
        premiumOnlyText,
        browserShading,
      }),
    [
      instances,
      mapById,
      dpr,
      pixelExact,
      resolutionScale,
      rasterScale,
      canPreview,
      overlayZIndex,
      presetById,
      presetKinds,
      nativeKinds,
      online,
      customLayerDefs,
      integratedLayerDefMap,
      viewshedImage,
      radarFrames,
      premium,
      premiumOnlyText,
      browserShading,
    ],
  );

  useWmsFailureToast(layers, mapById);

  // As Leaflet did: no zooming out past where every drawn map is blank.
  // Clamped: MapLibre throws on a min zoom past the max (a custom map's may be).
  const minZoom = layers.length
    ? Math.max(
        0,
        Math.min(
          maxZoom,
          ...layers.map((layer) => ('minZoom' in layer && layer.minZoom) || 0),
        ),
      )
    : 0;

  // In-browser shading: an edit re-shades the tiles in place in the next frame
  // (`ShadingLayer`), their URLs unchanged.
  const shadingSources = useRef<string[]>([]);

  useEffect(() => {
    const map = ref.current?.getMap();

    let changed = false;

    const sources: string[] = [];

    for (const layer of layers) {
      if (layer.kind === 'raster' && layer.shading) {
        sources.push(layer.id);

        changed = setBrowserShading(layer.id, layer.shading) || changed;
      }
    }

    shadingSources.current = sources;

    if (map) {
      syncShadingLayers(map, sources);
    }

    if (changed) {
      map?.triggerRepaint();
    }
  }, [layers]);

  const vectorStyles = useVectorStyles(layers, mapById);

  const language = useAppSelector((state) => state.l10n.language);

  const labelLanguages = useAppSelector((state) => state.map.labelLanguages);

  const labelLatin = useAppSelector((state) => state.map.labelLatin);

  const labelLocal = useAppSelector((state) => state.map.labelLocal);

  // Tile pixels are copied, not blended, only while they meet device pixels
  // one to one.
  const [northUp, setNorthUp] = useState(true);

  const terrain3dModel = useAppSelector((state) => state.map.terrain3dModel);

  const terrain3dExaggeration = useAppSelector(
    (state) => state.map.terrain3dExaggeration,
  );

  const globe = useAppSelector((state) => state.map.globe);

  // Past the free zooms a token is sent (`transformRequest`); without one the
  // server refuses all but the teaser quarter, and mixed tiles would show
  // seams, so the free deepest zoom is drawn enlarged instead.
  const terrainMaxZoom = useAppSelector((state) =>
    isPremium(state.auth.user) ? TERRAIN_MAX_ZOOM : TERRAIN_FREE_MAX_ZOOM,
  );

  // The whole style, which react-maplibre hands to MapLibre to apply what
  // changed; a new object is diffed even when equal, so it is memoized.
  const mapStyle = useMemo(
    () =>
      buildMapStyle(layers, vectorStyles, {
        offset,
        featureScale,
        // Tilted, no pixel meets one of the screen's.
        resampling:
          pixelExact && northUp && !tilted && !globe ? 'nearest' : 'linear',
        labels: {
          languages: labelLanguages ?? [language],
          latin: labelLatin,
          local: labelLocal,
        },
        terrain: {
          tiles: TERRAIN_TILES,
          model: terrain3dModel,
          maxzoom: terrainMaxZoom,
          // Relief on a tilted map only, where it shows.
          on: tilted && terrain3dModel !== 'none',
          exaggeration: terrain3dExaggeration,
        },
        globe,
      }),
    [
      layers,
      vectorStyles,
      offset,
      featureScale,
      pixelExact,
      northUp,
      language,
      labelLanguages,
      labelLatin,
      labelLocal,
      tilted,
      terrain3dModel,
      terrain3dExaggeration,
      globe,
      terrainMaxZoom,
    ],
  );

  // The premium token on terrain tiles from the premium zoom up only, as the
  // tile layers send it: free tiles stay shared in caches. Read per request,
  // as MapLibre takes this once, at creation.
  function transformRequest(url: string) {
    const user = store.getState().auth.user;

    // A signed-in user's own private photos are in theirs.
    if (user && url.startsWith(GALLERY_TILES_URL)) {
      return { url, headers: { Authorization: `Bearer ${user.authToken}` } };
    }

    const z = TERRAIN_ZOOM.exec(url)?.[1];

    return user &&
      isPremium(user) &&
      z !== undefined &&
      Number(z) > TERRAIN_FREE_MAX_ZOOM
      ? { url, headers: { Authorization: `Bearer ${user.authToken}` } }
      : { url };
  }

  // None over vector maps alone; see `effectiveZoomSnap`.
  const zoomSnap = useAppSelector((state) => effectiveZoomSnap(state.map));

  // The store's grid is MapLibre's too, the two zooms being a whole level
  // apart; a shifted grid MapLibre can't snap to, so `handleMoveEnd` does.
  const maplibreZoomSnap = offset ? 0 : zoomSnap;

  useEffect(() => {
    ref.current?.getMap().setZoomSnap(maplibreZoomSnap);
  }, [maplibreZoomSnap]);

  // A raster map added over a free zoom: the store rounds the zoom it is sent,
  // and the map follows.
  useEffect(() => {
    const current = store.getState().map.zoom;

    if (
      zoomSnap &&
      Math.abs(snapZoom(current, zoomSnap, 0) - current) > EPSILON
    ) {
      dispatch(mapRefocus({ zoom: current }));
    }
  }, [zoomSnap, store, dispatch]);

  const shownRef = useRef<{
    lat: number;
    lon: number;
    zoom: number;
    offset: number;
    bearing: number;
    pitch: number;
    following: boolean;
  }>(undefined);

  // Whether a followed position waits for the map to stop moving.
  const positionWaitsRef = useRef(false);

  useEffect(() => {
    const map = ref.current?.getMap();

    const shown = shownRef.current;

    const following = store.getState().map.gpsTracked;

    shownRef.current = { lat, lon, zoom, offset, bearing, pitch, following };

    if (map) {
      // Moving there now would undo a turn, tilt or zoom under way, which the
      // store learns of only as it ends; `syncStore` moves there then. Not as
      // following starts, which cuts short whatever glides.
      if (
        following &&
        shown?.following &&
        (map.isMoving() || isCompassTurning()) &&
        shown.zoom === zoom &&
        shown.offset === offset &&
        shown.bearing === bearing &&
        shown.pitch === pitch
      ) {
        positionWaitsRef.current = true;

        return;
      }

      positionWaitsRef.current = false;

      // Following, the store owns the center.
      const center = shown?.lat === lat && shown.lon === lon && !following;

      showView(map, { lat, lon, zoom, bearing, pitch }, offset, dispatch, {
        center,
        zoom: center && shown?.zoom === zoom && shown.offset === offset,
      });
    }
  }, [lat, lon, zoom, bearing, pitch, offset, dispatch, store]);

  // Set once its first style is in, its tiles maybe still loading.
  const [loadedMap, setLoadedMap] = useState<RawMap>();

  useEffect(() => {
    if (loadedMap) {
      syncBrightnessLayer(loadedMap, brightness);
    }
  }, [loadedMap, brightness]);

  usePremiumTileClick(loadedMap, layers, !tilted);

  const tiltedRef = useRef(tilted);

  // Their sources stay, so only the premium tiles load anew, the old ones shown
  // until then.
  useEffect(() => {
    setTilesTilted(tilted);

    if (tiltedRef.current !== tilted) {
      tiltedRef.current = tilted;

      if (loadedMap) {
        refreshPremiumTiles(loadedMap, layers);
      }
    }
  }, [tilted, loadedMap, layers]);

  // The layers whose tiles name their datasets, and the types credited last.
  const creditedLayersRef = useRef<RasterLayerSpec[]>([]);

  const creditedTypesRef = useRef(new Set<string>());

  // The tiles on screen of each layer that credits by its tiles, for the
  // credit to read their datasets off (`tileAttribution.ts`).
  function updateCredits(map: RawMap) {
    const bounds = viewBounds(map);

    // The map's own: the store's may be ahead of it.
    const storeZoom = toStoreZoom(map.getZoom(), currentOffset());

    // Turned or tilted, the bounds take in tiles off screen, which MapLibre
    // never loads and which would leave the credit unknown.
    const container = map.getContainer();

    const screen = [
      { x: 0, y: 0 },
      { x: container.clientWidth, y: 0 },
      { x: container.clientWidth, y: container.clientHeight },
      { x: 0, y: container.clientHeight },
    ];

    // So is the globe's face, which no mercator rectangle is. Corners behind
    // it project onto the screen too, which may credit a hidden tile but never
    // misses a drawn one.
    const reaches =
      map.getBearing() || map.getPitch() || store.getState().map.globe
        ? ([west, south, east, north]: Bbox) =>
            polygonsOverlap(
              screen,
              [
                [west, north],
                [east, north],
                [east, south],
                [west, south],
              ].map(([lon, lat]) => map.project([lon!, lat!])),
            )
        : undefined;

    const types = new Set<string>();

    for (const layer of creditedLayersRef.current) {
      const type = layer.attribution;

      // Not drawn below its min zoom.
      if (!type || (layer.minZoom !== undefined && storeZoom < layer.minZoom)) {
        continue;
      }

      types.add(type);

      // The tiles drawn, as MapLibre picked them; computed at one zoom only
      // before it draws any, which a tilted view's coarser far tiles miss.
      setViewTiles(
        type,
        drawnTileKeys(map, layer.id, type) ??
          tileKeysInView(
            type,
            bounds,
            map.getZoom(),
            layer.tileSize,
            layer.maxzoom,
            reaches,
          ),
      );
    }

    for (const type of creditedTypesRef.current) {
      if (!types.has(type)) {
        setViewTiles(type, undefined);
      }
    }

    creditedTypesRef.current = types;
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: `updateCredits` reads refs and the store only
  useEffect(() => {
    creditedLayersRef.current = layers.filter(
      (layer): layer is RasterLayerSpec =>
        layer.kind === 'raster' && layer.attribution !== undefined,
    );

    if (loadedMap) {
      updateCredits(loadedMap);
    }
  }, [layers, loadedMap]);

  // The drawn tiles change as a credited layer's tiles load, not only at
  // `moveend`; and `idle` never comes while something animates (the radar).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `updateCredits` reads refs and the store only
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    let frame: number | undefined;

    const update = () => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;

        updateCredits(loadedMap);
      });
    };

    const handleSourceData = (e: MapSourceDataEvent) => {
      if (
        e.tile &&
        creditedLayersRef.current.some((layer) => layer.id === e.sourceId)
      ) {
        update();
      }
    };

    loadedMap.on('sourcedata', handleSourceData);

    loadedMap.on('idle', update);

    return () => {
      loadedMap.off('sourcedata', handleSourceData);

      loadedMap.off('idle', update);

      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [loadedMap]);

  // The map layers' `useTerrainRestyle`: raster sources take no feature state,
  // so the draped textures are dropped instead, again once the paint has eased.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    const redrape = () => {
      if (loadedMap.terrain) {
        loadedMap.terrain.tileManager.releaseAllRTT();

        loadedMap.triggerRepaint();
      }
    };

    redrape();

    const timer = window.setTimeout(redrape, EASED);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadedMap, mapStyle]);

  // `data-idle` on the map's element while MapLibre is idle (every tile in,
  // nothing moving), for scripts that capture the map, such as the manual's.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    const el = loadedMap.getContainer();

    const idle = () => {
      el.setAttribute('data-idle', '');
    };

    const busy = () => {
      el.removeAttribute('data-idle');
    };

    // Data that lands without a frame to draw it gets no `idle`; one is asked
    // for while busy.
    const data = () => {
      if (!el.hasAttribute('data-idle')) {
        loadedMap.triggerRepaint();
      }
    };

    loadedMap.on('idle', idle);

    loadedMap.on('dataloading', busy);

    loadedMap.on('movestart', busy);

    loadedMap.on('data', data);

    if (loadedMap.loaded() && !loadedMap.isMoving()) {
      idle();
    } else {
      loadedMap.triggerRepaint();
    }

    return () => {
      loadedMap.off('idle', idle);

      loadedMap.off('dataloading', busy);

      loadedMap.off('movestart', busy);

      loadedMap.off('data', data);

      busy();
    };
  }, [loadedMap]);

  // Gone with the map.
  useEffect(
    () => () => {
      for (const type of creditedTypesRef.current) {
        setViewTiles(type, undefined);
      }

      creditedTypesRef.current = new Set();
    },
    [],
  );

  // `pixelRatio` is fixed at creation, so a change takes a new map.
  const mapKey = pixelExact
    ? `exact-${dpr}`
    : String(resolutionScale ?? 'auto');

  // The old map goes with its key, and with it the controller, so what awaits
  // the map waits for the new one rather than reaching the removed one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs as the key changes
  useEffect(() => () => setLoadedMap(undefined), [mapKey]);

  // What code outside the map reaches it by; see `mapController.ts`.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    setMapController(
      maplibreController(
        loadedMap,
        () => offsetNow(store),
        () => effectiveZoomSnap(store.getState().map),
      ),
    );

    return () => setMapController(undefined);
  }, [loadedMap, store]);

  // For the zoom-out button. `idle` comes after a new projection is in.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `minZoom` and `offset` move the limit
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    const update = () => {
      setLowestZoom(lowestStoreZoom(loadedMap, offsetNow(store)));
    };

    update();

    loadedMap.on('moveend', update);

    loadedMap.on('idle', update);

    return () => {
      loadedMap.off('moveend', update);

      loadedMap.off('idle', update);
    };
  }, [loadedMap, minZoom, offset, store]);

  // MapLibre's wheel would stop off a shifted grid and leave the rest to
  // `handleMoveEnd`, a second motion after a pause.
  useEffect(
    () =>
      loadedMap && offset && zoomSnap
        ? attachSteppedWheelZoom(loadedMap, () => ({
            step: zoomSnap,
            offset,
            minZoom: loadedMap.getMinZoom(true),
            maxZoom: loadedMap.getMaxZoom(),
          }))
        : undefined,
    [loadedMap, offset, zoomSnap],
  );

  // The point the last zoom gesture zoomed around, for `handleMoveEnd`'s snap.
  const zoomAround = useRef<[number, number]>(undefined);

  // Where the map was centered as its current zoom began, to tell a zoom that
  // carried the center along from one that kept it.
  const centerBeforeZoom = useRef<{ lat: number; lng: number }>(undefined);

  // A second finger places the map by hand, pinching or panning, which ends
  // following; it may end on the zoom it started from, leaving nothing else
  // to tell it by.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    const container = loadedMap.getContainer();

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length > 1 && store.getState().map.gpsTracked) {
        dispatch(mapRefocus({ gpsTracked: false }));
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });

    return () => container.removeEventListener('touchstart', onTouchStart);
  }, [loadedMap, store, dispatch]);

  function handleZoom(e: ViewStateChangeEvent) {
    const event = e.originalEvent;

    if (!event) {
      return;
    }

    const rect = e.target.getCanvasContainer().getBoundingClientRect();

    const points =
      'touches' in event && event.touches.length
        ? [...event.touches]
        : 'clientX' in event
          ? [event]
          : [];

    if (points.length) {
      zoomAround.current = [
        points.reduce((s, p) => s + p.clientX, 0) / points.length - rect.left,
        points.reduce((s, p) => s + p.clientY, 0) / points.length - rect.top,
      ];
    }
  }

  /** Tells the store the bounds, unless the map moves: its end will. */
  function settleBounds() {
    const map = ref.current?.getMap();

    if (map && !map.isMoving()) {
      setBounds(map, dispatch);
    }
  }

  function handleMoveEnd(e: ViewStateChangeEvent) {
    // A compass drag syncs once, as it ends, not on each of its moves.
    if (isCompassTurning()) {
      return;
    }

    const map = e.target;

    if (isProgrammaticMove()) {
      // Once the call is done: it may only have cut a move short to start
      // another, whose own end tells the bounds.
      queueMicrotask(settleBounds);
    } else if (!syncStore(map)) {
      return;
    } else if (!resizingRef.current) {
      // After the zoom, which what is fetched for the bounds reads.
      setBounds(map, dispatch);
    }

    updateCredits(map);
  }

  /** Tells the store where a move ended; `false` where a zoom snap follows. */
  function syncStore(map: RawMap): boolean {
    const state = store.getState().map;

    const moveOffset = currentOffset();

    const newZoom = toStoreZoom(map.getZoom(), moveOffset);

    // This gesture's only.
    const around = zoomAround.current;

    zoomAround.current = undefined;

    // A zoom off the step settles on it, away from the zoom the store still
    // holds, or the store rounds it back: MapLibre's `zoomSnap` misses a pinch
    // released without inertia, and any shifted grid. The snap's own move
    // syncs. A pan keeps any zoom.
    const zoomed = Math.abs(newZoom - state.zoom) > EPSILON;

    // Mostly off the grid.
    const lowest = lowestStoreZoom(map, moveOffset);

    // By the live tilt: a tilt about the pointer zooms too, and the store
    // learns of it only below.
    const step = effectiveZoomSnap({ ...state, pitch: map.getPitch() });

    // Clamped as MapLibre clamps it, or an off-grid limit eases forever. From
    // the lowest zoom, only up to the step the store would round it to.
    const snapped =
      newZoom <= lowest + 1e-6
        ? restingLowestZoom(newZoom, step, state.maxZoom)
        : Math.max(
            Math.min(snapGestureZoom(newZoom, state.zoom, step), state.maxZoom),
            lowest,
          );

    if (zoomed && Math.abs(snapped - newZoom) > EPSILON) {
      map.easeTo({
        zoom: toMaplibreZoom(snapped, moveOffset),
        duration: 150,
        ...(around && { around: map.unproject(around) }),
      });

      return false;
    }

    const { lat: newLat, lng: newLon } = map.getCenter().wrap();

    const before = centerBeforeZoom.current;

    centerBeforeZoom.current = undefined;

    // A zoom that carried the center along anchored on a point the user picked (wheel, pinch, double-click), which ends following;
    // one that kept it (`+`/`-`) doesn't.
    const delta = 5 / 2 ** state.zoom;

    const zoomedToPoint =
      zoomed &&
      before !== undefined &&
      (Math.abs(before.lat - newLat) > delta ||
        Math.abs(before.lng - newLon) > delta);

    if (state.gpsTracked && !zoomedToPoint) {
      // GPS owns the center while following: take the zoom and the turn and
      // tilt only.
      if (zoomed || !isOriented(map, state)) {
        dispatch(
          mapRefocus({
            zoom: newZoom,
            bearing: map.getBearing(),
            pitch: map.getPitch(),
            gpsTracked: true,
          }),
        );
      }

      if (positionWaitsRef.current) {
        positionWaitsRef.current = false;

        const synced = store.getState().map;

        // Before the render that sets it, or a map just tilted is moved to its
        // old step, off the store's zoom, and following ends.
        map.setZoomSnap(moveOffset ? 0 : effectiveZoomSnap(synced));

        showView(map, synced, moveOffset, dispatch);
      }

      return true;
    }

    positionWaitsRef.current = false;

    if (!isOver(map, state, moveOffset) || !isOriented(map, state)) {
      // The store's own moves end where it has them.
      noteMapMoved();

      dispatch(mapRefocus(viewOf(map, moveOffset)));
    }

    return true;
  }

  const resizeTimer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(resizeTimer.current), []);

  // MapLibre fires a `moveend` right after each `resize`.
  const resizingRef = useRef(false);

  // The bounds once the size settles, as they are fetched for.
  function handleResize() {
    resizingRef.current = true;

    queueMicrotask(() => {
      resizingRef.current = false;
    });

    window.clearTimeout(resizeTimer.current);

    resizeTimer.current = window.setTimeout(settleBounds, RESIZE_SETTLE_MS);
  }

  const m = useMessages();

  const [noWebGl, setNoWebGl] = useState(false);

  // Every error of the map's comes here; without a handler react-maplibre logs
  // them itself.
  function handleError({ error }: { error: Error }) {
    console.error(error);

    if (error instanceof GPUInitializationError) {
      setNoWebGl(true);
    }
  }

  const startedMapRef = useRef<RawMap>(undefined);

  function handleStyleData(e: MapStyleDataEvent) {
    // The map is usable from its first style on; `load` waits for the first
    // view's every tile, which a hanging server holds up.
    if (startedMapRef.current !== e.target) {
      startedMapRef.current = e.target;

      handleStart(e);
    }

    // A new or reordered style moves or drops the shading layers and the
    // brightness one.
    syncShadingLayers(e.target, shadingSources.current);

    syncBrightnessLayer(e.target, brightness);
  }

  function handleStart(e: MapEvent) {
    setLoadedMap(e.target);

    // A map made anew (`mapKey`) may succeed where the last one failed.
    setNoWebGl(false);

    // react-maplibre hands every new style to `setStyle` with no say in it;
    // the overlays it adds at runtime would be diffed away and blink back.
    const setStyle = e.target.setStyle.bind(e.target);

    e.target.setStyle = (style, options) =>
      setStyle(style, { ...options, transformStyle: keepOverlays });

    const loadOffset = currentOffset();

    e.target.setZoomSnap(
      loadOffset ? 0 : effectiveZoomSnap(store.getState().map),
    );

    // Created asynchronously, the map may have missed view changes.
    showView(e.target, store.getState().map, loadOffset, dispatch);

    setBounds(e.target, dispatch);

    setNorthUp(Math.abs(e.target.getBearing()) < EPSILON);

    setTilted(e.target.getPitch() > 0);
  }

  function handleDragStart() {
    if (store.getState().map.gpsTracked) {
      dispatch(mapRefocus({ gpsTracked: false }));
    }
  }

  function handleRotateEnd(e: ViewStateChangeEvent) {
    setNorthUp(Math.abs(e.target.getBearing()) < EPSILON);
  }

  return (
    <>
      <MaplibreGlMap
        ref={ref}
        key={mapKey}
        initialViewState={{
          latitude: lat,
          longitude: lon,
          zoom: toMaplibreZoom(zoom, offset),
          bearing,
          pitch,
        }}
        mapStyle={mapStyle}
        minZoom={toMaplibreZoom(minZoom, offset)}
        maxZoom={toMaplibreZoom(maxZoom, offset)}
        // Tilted by gesture at any time: a right-drag, or two fingers.
        maxPitch={85}
        dragRotate={dragRotateOptions(dragRotation)}
        onPitch={(e: ViewStateChangeEvent) =>
          setTilted(e.target.getPitch() > 0)
        }
        transformRequest={transformRequest}
        // Only the starting value; the effect above carries later changes.
        zoomSnap={maplibreZoomSnap}
        // Pixel-exact draws at the screen's own density, as it ignores the
        // resolution scale.
        pixelRatio={pixelExact ? dpr : (resolutionScale ?? undefined)}
        attributionControl={false}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          ...mapBackgroundStyle(backgroundColor, checkerboard),
        }}
        onMoveEnd={handleMoveEnd}
        onDragStart={handleDragStart}
        onRotateEnd={handleRotateEnd}
        onZoom={handleZoom}
        onZoomStart={(e: ViewStateChangeEvent) => {
          zoomAround.current = undefined;

          // A gesture's own start only: the snap ease after it must not take
          // the place of where the gesture began.
          if (e.originalEvent) {
            centerBeforeZoom.current = e.target.getCenter().wrap();
          }
        }}
        onStyleData={handleStyleData}
        onResize={handleResize}
        onError={handleError}
      >
        <Overlays />
      </MaplibreGlMap>

      {noWebGl && (
        <div
          className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3 pe-none"
          style={{ zIndex: 1 }}
        >
          <Alert
            variant="danger"
            className="m-0 pe-auto"
            style={{ maxWidth: '30rem' }}
          >
            {m?.mapLayers.noWebGl}
          </Alert>
        </div>
      )}
    </>
  );
}
