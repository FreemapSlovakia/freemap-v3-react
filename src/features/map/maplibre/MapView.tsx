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
import {
  effectiveZoomSnap,
  gestureZoomSnap,
} from '@features/map/model/zoomSnap.js';
import {
  duringProgrammaticMove,
  isProgrammaticMove,
} from '@features/map/moveOrigin.js';
import { rasterFeatureScale } from '@features/map/tileScale.js';
import {
  pixelExactApplies,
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
import { angleDiff } from '@shared/mathUtils.js';
import {
  type MapEvent,
  Map as MaplibreGlMap,
  type MapRef,
  type MapStyleDataEvent,
  type ViewStateChangeEvent,
} from '@vis.gl/react-maplibre';
import {
  GPUInitializationError,
  LngLat,
  type Map as RawMap,
} from 'maplibre-gl';
import { usePremiumTiles } from './premiumTileClick.js';
import { syncShadingLayers } from './shadingLayer.js';
// Imported for its side effect: answers the `fmtile://` tiles of `protocolTiles`.
import { setPremiumTileToken } from './tileProtocol.js';
import './glyphProtocol.js';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { getViewshedImageUrl } from '@features/viewshed/renderHolder.js';
import { useRadarPool } from '@features/weatherRadar/radarPool.js';
import {
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-bootstrap';
import { useDispatch, useStore } from 'react-redux';
import { setMapController } from '../mapController.js';
import { syncBrightnessLayer } from './brightnessLayer.js';
import { dragRotateOptions, effectiveDragRotation } from './dragRotate.js';
import { type DrawnLayer, drawnLayers } from './drawnLayers.js';
import { maplibreController, viewBounds } from './maplibreController.js';
import { buildMapStyle } from './mapStyle.js';
import { keepOverlays } from './overlays/keepOverlays.js';
import { Overlays } from './overlays/Overlays.js';
import { useTerrainRedrape } from './overlays/terrainRestyle.js';
import {
  authorizeRequest,
  TERRAIN_TILES,
  terrainMaxZoom,
} from './terrainTiles.js';
import { useIdleMarker } from './useIdleMarker.js';
import { useTileCredits } from './useTileCredits.js';
import { useVectorStyles } from './useVectorStyles.js';
import { useWmsFailureToast } from './useWmsFailureToast.js';
import {
  globeMinZoomSlack,
  globeSize,
  lowestStoreZoom,
  MAX_MERCATOR_LAT,
  offsetNow,
  setMaplibreZoomSnap,
  settleOnGlobe,
  snapGestureZoom,
  toMaplibreZoom,
  toStoreZoom,
  withoutZoomSnap,
} from './zoom.js';

const EPSILON = 1e-9;

const RESIZE_SETTLE_MS = 200;

// How long a lost WebGL context is waited for before a new map is made.
const RESTORE_WAIT_MS = 3000;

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
  return (
    Math.abs(angleDiff(map.getBearing(), view.bearing)) <= ANGLE_EPSILON &&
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
    withoutZoomSnap(map, () =>
      map.jumpTo({
        center: [view.lon, view.lat],
        zoom: toMaplibreZoom(view.zoom, offset),
        bearing: view.bearing,
        pitch: view.pitch,
      }),
    ),
  );

  sync();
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

  const globe = useAppSelector((state) => state.map.globe);

  const maxZoom = useAppSelector((state) => state.map.maxZoom);

  const dragRotation = useAppSelector((state) =>
    effectiveDragRotation(state.map),
  );

  const featureScale = useAppSelector((state) => state.map.featureScale);

  const brightness = useAppSelector((state) => state.map.brightness);

  const backgroundColor = useAppSelector((state) => state.map.backgroundColor);

  const checkerboard = useAppSelector(
    (state) => state.map.backgroundCheckerboard,
  );

  const instances = useAppSelector(layerInstancesSelector);

  const mapById = useAppSelector(mapByIdSelector);

  const dpr = useDevicePixelRatio();

  const pixelExactPref = useAppSelector((state) => state.map.pixelExact);

  const rasterScale = rasterFeatureScale(featureScale, pixelExactPref);

  // MapLibre's zoom sits this far off whole levels.
  const offset = zoomGridOffset(pixelExactPref, featureScale, dpr);

  const pixelExact = pixelExactApplies(pixelExactPref, dpr);

  // A pinch leaves the zoom off the step, where no tile pixel meets the screen's.
  const onStep = useAppSelector(
    (state) =>
      Math.abs(
        snapZoom(state.map.zoom, effectiveZoomSnap(state.map)) - state.map.zoom,
      ) < 1e-6,
  );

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
        effectiveDpr: tileDensity(pixelExact, dpr),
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

  const rasterSlack = globeMinZoomSlack(globe, pixelExactPref, dpr);

  // As Leaflet did: no zooming out past where every drawn map is blank.
  // Clamped: MapLibre throws on a min zoom past the max (a custom map's may be).
  const minZoom = layers.length
    ? Math.max(
        0,
        Math.min(
          maxZoom,
          ...layers.map((layer) => {
            const lowest = ('minZoom' in layer && layer.minZoom) || 0;

            return layer.kind === 'raster' ? lowest - rasterSlack : lowest;
          }),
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

  // The layers as the style reads them, new only as they differ: not by a
  // shading edit, nor by radar frames published again.
  const styleLayersKey = useMemo(
    () =>
      JSON.stringify(
        layers.map((layer) =>
          layer.kind === 'raster' ? { ...layer, shading: undefined } : layer,
        ),
      ),
    [layers],
  );

  const styleLayers = useMemo(
    () => JSON.parse(styleLayersKey) as DrawnLayer[],
    [styleLayersKey],
  );

  // The whole style, which react-maplibre hands to MapLibre to apply what
  // changed; a new object is diffed even when equal, so it is memoized.
  const mapStyle = useMemo(
    () =>
      buildMapStyle(styleLayers, vectorStyles, {
        offset,
        featureScale,
        // Tilted, no pixel meets one of the screen's.
        resampling:
          pixelExact && onStep && northUp && !tilted ? 'nearest' : 'linear',
        labels: {
          languages: labelLanguages ?? [language],
          latin: labelLatin,
          local: labelLocal,
        },
        terrain: {
          tiles: TERRAIN_TILES,
          model: terrain3dModel,
          maxzoom: terrainMaxZoom(premium),
          // Relief on a tilted map only, where it shows.
          on: tilted && terrain3dModel !== 'none',
          exaggeration: terrain3dExaggeration,
        },
        globe,
        rasterSlack,
        featureZ: overlayZIndex,
      }),
    [
      styleLayers,
      vectorStyles,
      offset,
      featureScale,
      pixelExact,
      onStep,
      northUp,
      language,
      labelLanguages,
      labelLatin,
      labelLocal,
      tilted,
      terrain3dModel,
      terrain3dExaggeration,
      globe,
      rasterSlack,
      premium,
      overlayZIndex,
    ],
  );

  const gestureSnap = useAppSelector((state) => gestureZoomSnap(state.map));

  useEffect(() => {
    const map = ref.current?.getMap();

    if (map) {
      setMaplibreZoomSnap(map, gestureSnap, offset);
    }
  }, [gestureSnap, offset]);

  const storeZoom = useAppSelector((state) => state.map.zoom);

  const shownStep = useRef({ step: gestureSnap, zoom: storeZoom });

  // A raster map added over a free zoom: the store rounds the zoom it is sent,
  // and the map follows. Not where the zoom changed with the step (a link, a
  // saved map) or on mount, nor on the step a zoom across `GLOBE_FLAT_ZOOM`
  // brings, which would undo a pinch.
  useEffect(() => {
    const shown = shownStep.current;

    shownStep.current = { step: gestureSnap, zoom: storeZoom };

    if (shown.step === gestureSnap || shown.zoom !== storeZoom) {
      return;
    }

    const state = store.getState().map;

    const snapped = snapZoom(state.zoom, effectiveZoomSnap(state));

    if (Math.abs(snapped - state.zoom) > EPSILON) {
      dispatch(mapRefocus({ zoom: snapped }));
    }
  }, [gestureSnap, storeZoom, store, dispatch]);

  const shownRef = useRef<View & { offset: number; following: boolean }>(
    undefined,
  );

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

  usePremiumTiles(loadedMap, layers, tilted);

  const updateCredits = useTileCredits(loadedMap, layers);

  useTerrainRedrape(loadedMap, mapStyle);

  useIdleMarker(loadedMap);

  // Without its WebGL context (Android takes it from a sleeping phone) a map
  // has no style, and most of its methods throw.
  const [contextLost, setContextLost] = useState(false);

  const [contextRestores, setContextRestores] = useState(0);

  // A change of the offset takes a new map: moving a live one's zoom limits may
  // clamp its zoom, which would be stored. So does a restored context, as
  // MapLibre's own restore misses what changed meanwhile.
  const mapKey = `${pixelExact ? `exact-${dpr}` : 'auto'}/${offset}/${contextRestores}`;

  // The old map goes with its key, and with it the controller, so what awaits
  // the map waits for the new one rather than reaching the removed one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs as the key changes
  useEffect(() => () => setLoadedMap(undefined), [mapKey]);

  // From creation, as a context may be lost before the first style is in.
  // react-maplibre creates the map asynchronously, so an effect would miss it.
  // Stable: a new callback is detached and attached again, the loss forgotten.
  const attachMap = useCallback((mapRef: MapRef | null) => {
    ref.current = mapRef;

    const map = mapRef?.getMap();

    if (!map) {
      return;
    }

    setContextLost(false);

    const onLost = () => {
      setContextLost(true);

      setLoadedMap(undefined);
    };

    const onRestored = () => {
      setContextRestores((count) => count + 1);
    };

    map.on('webglcontextlost', onLost);

    map.on('webglcontextrestored', onRestored);

    // React calls this instead of the ref with null.
    return () => {
      ref.current = null;

      map.off('webglcontextlost', onLost);

      map.off('webglcontextrestored', onRestored);
    };
  }, []);

  // A context the browser doesn't give back (or MapLibre fails to set up
  // again) would leave the map blank: a new one is made while shown.
  useEffect(() => {
    if (!contextLost) {
      return;
    }

    let timer: number | undefined;

    const wait = () => {
      window.clearTimeout(timer);

      if (document.visibilityState === 'visible') {
        timer = window.setTimeout(() => {
          setContextRestores((count) => count + 1);
        }, RESTORE_WAIT_MS);
      }
    };

    wait();

    document.addEventListener('visibilitychange', wait);

    return () => {
      window.clearTimeout(timer);

      document.removeEventListener('visibilitychange', wait);
    };
  }, [contextLost]);

  // What code outside the map reaches it by; see `mapController.ts`.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    setMapController(
      maplibreController(
        loadedMap,
        () => offsetNow(store),
        (zoom) => effectiveZoomSnap({ ...store.getState().map, zoom }),
      ),
    );

    return () => setMapController(undefined);
  }, [loadedMap, store]);

  // MapLibre takes the limit as the equator's, and a pan towards a pole lowers
  // the zoom: held at any latitude, such a pan enlarges the globe.
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    const lowest = toMaplibreZoom(minZoom, offset);

    const before = loadedMap.getZoom();

    loadedMap.setTransformConstrain(
      // The whole world's (0) needs no lower tiles.
      globe && minZoom > 0
        ? // Replaces the whole of MapLibre's own, so the center's latitude too.
          (center, zoom) => ({
            center: new LngLat(
              center.lng,
              Math.max(
                -MAX_MERCATOR_LAT,
                Math.min(MAX_MERCATOR_LAT, center.lat),
              ),
            ),
            zoom: Math.max(lowest, Math.min(loadedMap.getMaxZoom(), zoom)),
          })
        : null,
    );

    const zoom = loadedMap.getZoom();

    if (zoom === before || loadedMap.isMoving()) {
      return;
    }

    // It moves the map without an event. A store already ahead keeps its zoom.
    if (
      Math.abs(store.getState().map.zoom - toStoreZoom(before, offset)) <=
      EPSILON
    ) {
      replacingEntry(() =>
        store.dispatch(mapRefocus({ zoom: toStoreZoom(zoom, offset) })),
      );
    }

    duringProgrammaticMove(() => loadedMap.fire('moveend'));
  }, [loadedMap, globe, minZoom, offset, store]);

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

  // Whether fingers zoomed the map, which then stops where they leave it: no
  // step, for MapLibre's inertia neither. Until the next gesture.
  const fingerZoom = useRef(false);

  /** Ends a finger zoom, giving MapLibre its step back; whether one ran. */
  function endFingerZoom(map: RawMap): boolean {
    if (!fingerZoom.current) {
      return false;
    }

    fingerZoom.current = false;

    setMaplibreZoomSnap(
      map,
      gestureZoomSnap(store.getState().map),
      offsetNow(store),
    );

    return true;
  }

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
      // A touch stopping a pinch's glide: its end is still the pinch's.
      if (!loadedMap.isMoving()) {
        endFingerZoom(loadedMap);
      }

      if (event.touches.length > 1 && store.getState().map.gpsTracked) {
        dispatch(mapRefocus({ gpsTracked: false }));
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });

    return () => container.removeEventListener('touchstart', onTouchStart);
  }, [loadedMap, store, dispatch]);

  // Whether a gesture's settling on the globe runs. Around a point it turns the
  // globe, so it ends a bit off the step, which must not settle again.
  const settlingOnGlobe = useRef(false);

  // Whether MapLibre stepped the zoom under way itself: a wheel's (not a
  // trackpad's), a double click's or tap's, a pinch's inertia. On the globe that
  // ends off the step, and pulling it back would show as a spring.
  const steppedByMap = useRef(false);

  function handleZoom(e: ViewStateChangeEvent) {
    const event = e.originalEvent;

    if (!event) {
      return;
    }

    if (event.type === 'touchmove' && !fingerZoom.current) {
      fingerZoom.current = true;

      e.target.setZoomSnap(0);
    }

    steppedByMap.current =
      event.type === 'dblclick' ||
      event.type === 'touchend' ||
      (event.type === 'wheel' &&
        (e.target.scrollZoom as unknown as { _type?: string })._type ===
          'wheel');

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

    // MapLibre's restore of a lost context moves a map that a new one replaces.
    if (!map.style) {
      return;
    }

    if (isProgrammaticMove()) {
      // A pinch's glide cut short by the store's move.
      endFingerZoom(map);

      // It may have cut a gesture's settling short.
      settlingOnGlobe.current = false;

      steppedByMap.current = false;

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

    const moveOffset = offsetNow(store);

    const newZoom = toStoreZoom(map.getZoom(), moveOffset);

    const fingers = endFingerZoom(map);

    // A two-finger turn or pan drifts the zoom a little, which goes back.
    const free = fingers && Math.abs(newZoom - state.zoom) >= 0.05;

    // This gesture's only.
    const around = zoomAround.current;

    zoomAround.current = undefined;

    // A zoom off the step, but a finger's, settles on it, away from the zoom the
    // store still holds, or the store rounds it back: MapLibre's `zoomSnap`
    // misses a gesture released without inertia. The snap's own move syncs. A pan keeps any zoom.
    const zoomed = Math.abs(newZoom - state.zoom) > EPSILON;

    // Mostly off the grid.
    const lowest = lowestStoreZoom(map, moveOffset);

    // By the live tilt: a tilt about the pointer zooms too, and the store
    // learns of it only below.
    const step = free
      ? 0
      : effectiveZoomSnap({
          ...state,
          pitch: map.getPitch(),
          zoom: newZoom,
        });

    const globeStep =
      !free && !step && !settlingOnGlobe.current && !steppedByMap.current
        ? gestureZoomSnap({ ...state, pitch: map.getPitch() })
        : 0;

    settlingOnGlobe.current = false;

    steppedByMap.current = false;

    const settled =
      fingers && !free && step
        ? state.zoom
        : globeStep
          ? settleOnGlobe(
              newZoom,
              globeSize(newZoom, map.getCenter().lat) -
                globeSize(state.zoom, state.lat),
              globeStep,
            )
          : // Zoomed in from the globe there is no step behind to count from.
            effectiveZoomSnap(state)
            ? snapGestureZoom(newZoom, state.zoom, step)
            : snapZoom(newZoom, step);

    // Clamped as MapLibre clamps it, or an off-grid limit eases forever. From
    // the lowest zoom, only up to the step the store would round it to.
    const snapped =
      newZoom <= lowest + 1e-6
        ? restingLowestZoom(newZoom, step, state.maxZoom)
        : Math.max(Math.min(settled, state.maxZoom), lowest);

    if (zoomed && Math.abs(snapped - newZoom) > EPSILON) {
      settlingOnGlobe.current = globeStep > 0;

      withoutZoomSnap(map, () =>
        map.easeTo({
          zoom: toMaplibreZoom(snapped, moveOffset),
          duration: 150,
          // Around a point near a pole, the globe would turn far away.
          ...(around &&
            !(globeStep && Math.abs(map.getCenter().lat) > 75) && {
              around: map.unproject(around),
            }),
        }),
      );

      return false;
    }

    const { lat: newLat, lng: newLon } = map.getCenter().wrap();

    const before = centerBeforeZoom.current;

    centerBeforeZoom.current = undefined;

    // A zoom that carried the center along anchored on a point the user picked
    // (wheel, pinch, double-click), which ends following; one that kept it
    // (`+`/`-`) doesn't.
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
            freeZoom: free,
          }),
        );
      }

      if (positionWaitsRef.current) {
        positionWaitsRef.current = false;

        const synced = store.getState().map;

        // Before the render that sets it, or a map just tilted is moved to its
        // old step, off the store's zoom, and following ends.
        setMaplibreZoomSnap(map, gestureZoomSnap(synced), moveOffset);

        showView(map, synced, moveOffset, dispatch);
      }

      return true;
    }

    positionWaitsRef.current = false;

    if (!isOver(map, state, moveOffset) || !isOriented(map, state)) {
      // The store's own moves end where it has them.
      noteMapMoved();

      dispatch(mapRefocus({ ...viewOf(map, moveOffset), freeZoom: free }));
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
      // Null once the context is lost; a new map replaces this one then.
      e.target.style === null
        ? e.target
        : setStyle(style, { ...options, transformStyle: keepOverlays });

    const loadOffset = offsetNow(store);

    setMaplibreZoomSnap(
      e.target,
      gestureZoomSnap(store.getState().map),
      loadOffset,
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
        ref={attachMap}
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
        // The user is read per request, as MapLibre takes this once, at creation.
        transformRequest={(url: string) =>
          authorizeRequest(url, store.getState().auth.user)
        }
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
          if (e.originalEvent && !('touches' in e.originalEvent)) {
            endFingerZoom(e.target);
          }

          if (e.originalEvent) {
            centerBeforeZoom.current = e.target.getCenter().wrap();
          }
        }}
        onStyleData={handleStyleData}
        onResize={handleResize}
        onError={handleError}
      >
        {!contextLost && <Overlays />}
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
