import '@app/maplibreWorker.js';
import type { RootState } from '@app/store/store.js';
import { mapBackgroundStyle } from '@features/map/mapBackground.js';
import { mapRefocus, mapSetBounds } from '@features/map/model/actions.js';
import { layerInstancesSelector } from '@features/map/model/selectors.js';
import {
  duringMapSync,
  duringProgrammaticMove,
  isProgrammaticMove,
} from '@features/map/moveOrigin.js';
import { mapByIdSelector } from '@features/mapLibrary/model/selectors.js';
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
import type { Map as RawMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type ReactElement, useEffect, useRef } from 'react';
import { useDispatch, useStore } from 'react-redux';
import { rasterLayers } from './rasterLayers.js';
import { snapGestureZoom, toMaplibreZoom, toStoreZoom } from './zoom.js';

const EPSILON = 1e-9;

function setBounds(map: RawMap, dispatch: ReturnType<typeof useDispatch>) {
  const b = map.getBounds();

  dispatch(
    mapSetBounds([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]),
  );
}

type View = { lat: number; lon: number; zoom: number };

/** Whether the map shows the view. */
function isAt(map: RawMap, view: View): boolean {
  const { lat, lng } = map.getCenter().wrap();

  return (
    Math.abs(lat - view.lat) <= EPSILON &&
    Math.abs(lng - view.lon) <= EPSILON &&
    Math.abs(toStoreZoom(map.getZoom()) - view.zoom) <= EPSILON
  );
}

/** Moves the map to the store's view. */
function showView(
  map: RawMap,
  view: View,
  dispatch: ReturnType<typeof useDispatch>,
) {
  if (isAt(map, view)) {
    return;
  }

  duringProgrammaticMove(() =>
    map.jumpTo({
      center: [view.lon, view.lat],
      zoom: toMaplibreZoom(view.zoom),
    }),
  );

  // MapLibre clamps the zoom and the latitude and wraps the longitude, and
  // `jumpTo`'s own `moveend` is skipped: tell the store where it landed.
  if (!isAt(map, view)) {
    const { lat, lng } = map.getCenter().wrap();

    duringMapSync(() =>
      dispatch(mapRefocus({ lat, lon: lng, zoom: toStoreZoom(map.getZoom()) })),
    );
  }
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

  const backgroundColor = useAppSelector((state) => state.map.backgroundColor);

  const checkerboard = useAppSelector(
    (state) => state.map.backgroundCheckerboard,
  );

  const instances = useAppSelector(layerInstancesSelector);

  const mapById = useAppSelector(mapByIdSelector);

  const dpr = useDevicePixelRatio();

  // The density the canvas is drawn at, as `pixelRatio` below.
  const layers = rasterLayers(instances, mapById, resolutionScale ?? dpr);

  const zoomSnap = useAppSelector((state) => state.map.zoomSnap);

  // The store's grid is MapLibre's too, the two zooms being a whole level apart.
  useEffect(() => {
    ref.current?.getMap().setZoomSnap(zoomSnap);
  }, [zoomSnap]);

  useEffect(() => {
    const map = ref.current?.getMap();

    if (map) {
      showView(map, { lat, lon, zoom }, dispatch);
    }
  }, [lat, lon, zoom, dispatch]);

  function handleMoveEnd(e: ViewStateChangeEvent) {
    const map = e.target;

    setBounds(map, dispatch);

    if (isProgrammaticMove()) {
      return;
    }

    const state = store.getState().map;

    const newZoom = toStoreZoom(map.getZoom());

    // MapLibre's `zoomSnap` misses a pinch released without inertia: settle it
    // on the step, away from the zoom the store still holds, or the store
    // rounds it back. The snap's own move syncs. A pan keeps any zoom.
    const zoomed = Math.abs(newZoom - state.zoom) > EPSILON;

    // Clamped as MapLibre clamps it, or an off-grid max zoom eases forever.
    const snapped = Math.min(
      snapGestureZoom(newZoom, state.zoom, state.zoomSnap),
      state.maxZoom,
    );

    if (zoomed && Math.abs(snapped - newZoom) > EPSILON) {
      map.easeTo({ zoom: toMaplibreZoom(snapped), duration: 150 });

      return;
    }

    if (state.gpsTracked) {
      if (zoomed) {
        dispatch(mapRefocus({ zoom: newZoom, gpsTracked: true }));
      }

      return;
    }

    const { lat: newLat, lng: newLon } = map.getCenter().wrap();

    if (!isAt(map, state)) {
      duringMapSync(() =>
        dispatch(mapRefocus({ lat: newLat, lon: newLon, zoom: newZoom })),
      );
    }
  }

  function handleViewport(e: MapEvent) {
    setBounds(e.target, dispatch);
  }

  function handleLoad(e: MapEvent) {
    e.target.setZoomSnap(store.getState().map.zoomSnap);

    // Created asynchronously, the map may have missed view changes.
    showView(e.target, store.getState().map, dispatch);

    setBounds(e.target, dispatch);
  }

  function handleDragStart() {
    if (store.getState().map.gpsTracked) {
      dispatch(mapRefocus({ gpsTracked: false }));
    }
  }

  return (
    <MaplibreGlMap
      ref={ref}
      // Fixed at creation, so a change takes a new map.
      key={resolutionScale ?? 'auto'}
      initialViewState={{
        latitude: lat,
        longitude: lon,
        zoom: toMaplibreZoom(zoom),
      }}
      mapStyle={{ version: 8, sources: {}, layers: [] }}
      minZoom={-1}
      maxZoom={toMaplibreZoom(maxZoom)}
      // Flat until 3D terrain: a tilted view's bounds reach the horizon, and
      // every bbox query takes them.
      maxPitch={0}
      // Only the starting value; the effect above carries later changes.
      zoomSnap={zoomSnap}
      pixelRatio={resolutionScale ?? undefined}
      attributionControl={false}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        ...mapBackgroundStyle(backgroundColor, checkerboard),
      }}
      onMoveEnd={handleMoveEnd}
      onDragStart={handleDragStart}
      onLoad={handleLoad}
      onResize={handleViewport}
    >
      {/* Top first, so each one's `beforeId` is on the map when it is added. */}
      {layers.toReversed().map((layer, i, above) => (
        <Source
          // react-maplibre updates a live source's tiles only, and only when
          // nothing else changed with them.
          key={[
            layer.id,
            layer.scheme,
            layer.minzoom,
            layer.maxzoom,
            ...layer.tiles,
          ].join('|')}
          id={layer.id}
          type="raster"
          tiles={layer.tiles}
          tileSize={256}
          scheme={layer.scheme}
          minzoom={layer.minzoom}
          maxzoom={layer.maxzoom}
        >
          <Layer
            id={layer.id}
            type="raster"
            beforeId={above[i - 1]?.id}
            paint={{ 'raster-opacity': layer.opacity }}
          />
        </Source>
      ))}
    </MaplibreGlMap>
  );
}
