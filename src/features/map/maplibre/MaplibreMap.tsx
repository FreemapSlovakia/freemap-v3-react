import '@app/maplibreWorker.js';
import type { RootState } from '@app/store/store.js';
import { hasRole } from '@features/auth/model/types.js';
import { brightnessRange } from '@features/map/brightness.js';
import { mapBackgroundStyle } from '@features/map/mapBackground.js';
import { mapRefocus, mapSetBounds } from '@features/map/model/actions.js';
import { layerInstancesSelector } from '@features/map/model/selectors.js';
import {
  duringMapSync,
  duringProgrammaticMove,
  isProgrammaticMove,
} from '@features/map/moveOrigin.js';
import { tileDensity, zoomGridOffset } from '@features/map/zoomGrid.js';
import {
  mapByIdSelector,
  overlayZIndexSelector,
} from '@features/mapLibrary/model/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import {
  Layer,
  type MapEvent,
  Map as MaplibreGlMap,
  type MapRef,
  Source,
  type ViewStateChangeEvent,
} from '@vis.gl/react-maplibre';
import type { Map as RawMap, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type ReactElement, useEffect, useRef, useState } from 'react';
import { useDispatch, useStore } from 'react-redux';
import { rasterLayers } from './rasterLayers.js';
import { snapGestureZoom, toMaplibreZoom, toStoreZoom } from './zoom.js';

const EPSILON = 1e-9;

// Constant: a new style object makes react-maplibre diff the live style to it,
// which drops every source and layer added since.
const EMPTY_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] };

function setBounds(map: RawMap, dispatch: ReturnType<typeof useDispatch>) {
  const b = map.getBounds();

  dispatch(
    mapSetBounds([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]),
  );
}

type View = { lat: number; lon: number; zoom: number };

/** Whether the map shows the view; `offset` as for `toStoreZoom`. */
function isAt(map: RawMap, view: View, offset: number): boolean {
  const { lat, lng } = map.getCenter().wrap();

  return (
    Math.abs(lat - view.lat) <= EPSILON &&
    Math.abs(lng - view.lon) <= EPSILON &&
    Math.abs(toStoreZoom(map.getZoom(), offset) - view.zoom) <= EPSILON
  );
}

/** Moves the map to the store's view. */
function showView(
  map: RawMap,
  view: View,
  offset: number,
  dispatch: ReturnType<typeof useDispatch>,
) {
  if (isAt(map, view, offset)) {
    return;
  }

  duringProgrammaticMove(() =>
    map.jumpTo({
      center: [view.lon, view.lat],
      zoom: toMaplibreZoom(view.zoom, offset),
    }),
  );

  // MapLibre clamps the zoom and the latitude and wraps the longitude, and
  // `jumpTo`'s own `moveend` is skipped: tell the store where it landed.
  if (!isAt(map, view, offset)) {
    const { lat, lng } = map.getCenter().wrap();

    duringMapSync(() =>
      dispatch(
        mapRefocus({
          lat,
          lon: lng,
          zoom: toStoreZoom(map.getZoom(), offset),
        }),
      ),
    );
  }
}

/** Pixel-exact where it applies: on a screen of fractional density. */
function isPixelExact(pixelExact: boolean, dpr: number) {
  return pixelExact && zoomGridOffset(true, dpr) !== 0;
}

/** The map drawn by MapLibre; opt-in, see `mapEngine.ts`. */
export default function MaplibreMap(): ReactElement {
  const ref = useRef<MapRef>(null);

  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const lat = useAppSelector((state) => state.map.lat);

  const lon = useAppSelector((state) => state.map.lon);

  const zoom = useAppSelector((state) => state.map.zoom);

  const maxZoom = useAppSelector((state) => state.map.maxZoom);

  const resolutionScale = useAppSelector((state) => state.map.resolutionScale);

  const featureScale = useAppSelector((state) => state.map.featureScale);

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

  // Read from the store where an effect or a handler can't wait for a render.
  function currentOffset() {
    const ratio = window.devicePixelRatio || 1;

    return isPixelExact(store.getState().map.pixelExact, ratio)
      ? zoomGridOffset(true, ratio)
      : 0;
  }

  const canPreview = useAppSelector((state) =>
    hasRole(state.auth.user, 'layerPreview'),
  );

  const overlayZIndex = useAppSelector(overlayZIndexSelector);

  // Each with the id of its source and layer, which changes with whatever
  // react-maplibre can't update in place: reusing it, the new source would be
  // taken for the old one, which the old one's cleanup then removes.
  const layers = rasterLayers(instances, mapById, {
    dpr,
    effectiveDpr: tileDensity(pixelExact, resolutionScale, dpr),
    resolutionScale,
    featureScale,
    pixelExact,
    canPreview,
    overlayZIndex,
  }).map((layer) => ({
    ...layer,
    id: [
      layer.id,
      layer.scheme,
      layer.tileSize,
      layer.maxzoom,
      ...layer.tiles,
    ].join('|'),
  }));

  const [brightnessMin, brightnessMax] = brightnessRange(brightness);

  // Tile pixels are copied, not blended, only while they meet device pixels
  // one to one.
  const [northUp, setNorthUp] = useState(true);

  const resampling = pixelExact && northUp ? 'nearest' : 'linear';

  const zoomSnap = useAppSelector((state) => state.map.zoomSnap);

  // The store's grid is MapLibre's too, the two zooms being a whole level
  // apart; a shifted grid MapLibre can't snap to, so `handleMoveEnd` does.
  const maplibreZoomSnap = offset ? 0 : zoomSnap;

  useEffect(() => {
    ref.current?.getMap().setZoomSnap(maplibreZoomSnap);
  }, [maplibreZoomSnap]);

  useEffect(() => {
    const map = ref.current?.getMap();

    if (map) {
      showView(map, { lat, lon, zoom }, offset, dispatch);
    }
  }, [lat, lon, zoom, offset, dispatch]);

  function handleMoveEnd(e: ViewStateChangeEvent) {
    const map = e.target;

    setBounds(map, dispatch);

    if (isProgrammaticMove()) {
      return;
    }

    const state = store.getState().map;

    const moveOffset = currentOffset();

    const newZoom = toStoreZoom(map.getZoom(), moveOffset);

    // A zoom off the step settles on it, away from the zoom the store still
    // holds, or the store rounds it back: MapLibre's `zoomSnap` misses a pinch
    // released without inertia, and any shifted grid. The snap's own move
    // syncs. A pan keeps any zoom.
    const zoomed = Math.abs(newZoom - state.zoom) > EPSILON;

    // Clamped as MapLibre clamps it, or an off-grid max zoom eases forever.
    const snapped = Math.min(
      snapGestureZoom(newZoom, state.zoom, state.zoomSnap),
      state.maxZoom,
    );

    if (zoomed && Math.abs(snapped - newZoom) > EPSILON) {
      map.easeTo({ zoom: toMaplibreZoom(snapped, moveOffset), duration: 150 });

      return;
    }

    if (state.gpsTracked) {
      if (zoomed) {
        dispatch(mapRefocus({ zoom: newZoom, gpsTracked: true }));
      }

      return;
    }

    const { lat: newLat, lng: newLon } = map.getCenter().wrap();

    if (!isAt(map, state, moveOffset)) {
      duringMapSync(() =>
        dispatch(mapRefocus({ lat: newLat, lon: newLon, zoom: newZoom })),
      );
    }
  }

  function handleViewport(e: MapEvent) {
    setBounds(e.target, dispatch);
  }

  function handleLoad(e: MapEvent) {
    const loadOffset = currentOffset();

    e.target.setZoomSnap(loadOffset ? 0 : store.getState().map.zoomSnap);

    // Created asynchronously, the map may have missed view changes.
    showView(e.target, store.getState().map, loadOffset, dispatch);

    setBounds(e.target, dispatch);

    setNorthUp(Math.abs(e.target.getBearing()) < EPSILON);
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
    <MaplibreGlMap
      ref={ref}
      // `pixelRatio` is fixed at creation, so a change takes a new map.
      key={pixelExact ? `exact-${dpr}` : (resolutionScale ?? 'auto')}
      initialViewState={{
        latitude: lat,
        longitude: lon,
        zoom: toMaplibreZoom(zoom, offset),
      }}
      mapStyle={EMPTY_STYLE}
      minZoom={toMaplibreZoom(0, offset)}
      maxZoom={toMaplibreZoom(maxZoom, offset)}
      // Flat until 3D terrain: a tilted view's bounds reach the horizon, and
      // every bbox query takes them.
      maxPitch={0}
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
      onLoad={handleLoad}
      onResize={handleViewport}
    >
      {/* Top first, so each one's `beforeId` is on the map when it is added. */}
      {layers.toReversed().map((layer, i, above) => (
        <Source
          key={layer.id}
          id={layer.id}
          type="raster"
          tiles={layer.tiles}
          tileSize={layer.tileSize}
          scheme={layer.scheme}
          maxzoom={layer.maxzoom}
        >
          <Layer
            id={layer.id}
            type="raster"
            beforeId={above[i - 1]?.id}
            minzoom={
              layer.minZoom === undefined
                ? undefined
                : toMaplibreZoom(layer.minZoom, offset)
            }
            paint={{
              'raster-opacity': layer.opacity,
              'raster-brightness-min': brightnessMin,
              'raster-brightness-max': brightnessMax,
              'raster-resampling': resampling,
            }}
          />
        </Source>
      ))}
    </MaplibreGlMap>
  );
}
