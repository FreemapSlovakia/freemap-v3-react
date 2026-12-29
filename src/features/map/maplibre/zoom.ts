import type { RootState } from '@app/store/store.js';
import type { Map as RawMap } from 'maplibre-gl';
import type { Store } from 'redux';
import { zoomGridOffset } from '../zoomGrid.js';

/**
 * MapLibre counts zoom on a 512 px world, the store on a 256 px one (as tile
 * URLs do), so the same view is one level lower in MapLibre. Links keep the store's.
 * `offset` shifts MapLibre's zoom off whole levels (see `zoomGridOffset`).
 */
export function toMaplibreZoom(storeZoom: number, offset = 0): number {
  return storeZoom - 1 + offset;
}

/**
 * A style layer's `minzoom` for the store's zoom. A bit under on a shifted grid:
 * MapLibre hides a layer below it, and its snapped zoom has float error.
 */
export function layerMinZoom(storeZoom: number, offset: number): number {
  return toMaplibreZoom(storeZoom, offset) - (offset ? 1e-6 : 0);
}

/**
 * Where a zoom gesture from `from` to `zoom` settles on the `snap` grid (0 =
 * none): the next step in the direction it went, so a small wheel tick still
 * takes a whole step. A drift too small to be meant snaps back.
 */
export function snapGestureZoom(
  zoom: number,
  from: number,
  snap: number,
): number {
  if (!snap) {
    return zoom;
  }

  const delta = zoom - from;

  const round =
    Math.abs(delta) < 0.05 ? Math.round : delta > 0 ? Math.ceil : Math.floor;

  // Within 1 % of a step counts as on it, so float error doesn't add a step.
  return round(Math.round(zoom / (snap / 100)) / 100) * snap;
}

// Mercator's end, past which MapLibre keeps the zoom of a turned globe.
export const MAX_MERCATOR_LAT = 85.051129;

/**
 * The size the globe is drawn at, in zoom levels. Turned to another latitude,
 * it keeps its size and MapLibre changes the zoom.
 */
export const globeSize = (zoom: number, lat: number): number =>
  zoom -
  Math.log2(
    Math.cos((Math.min(Math.abs(lat), MAX_MERCATOR_LAT) * Math.PI) / 180),
  );

/**
 * How far under its min zoom a raster layer still draws on the globe, whose zoom
 * is off the steps: its tile level rounds up to the lowest one that far, less
 * where pixel-exact tiles are of a level lower by their shift of the grid.
 */
export function globeMinZoomSlack(
  globe: boolean,
  pixelExact: boolean,
  dpr: number,
): number {
  return globe
    ? Math.max(0, 0.49 + Math.min(0, zoomGridOffset(pixelExact, 1, dpr)))
    : 0;
}

/**
 * Where a gesture that changed the globe's size by `grown` levels settles: on
 * the nearest step ahead, or at `zoom` where it only turned the globe. A zoom
 * around a point turns it too, ending off the step it aimed for either way.
 */
export function settleOnGlobe(
  zoom: number,
  grown: number,
  snap: number,
): number {
  const nearest = Math.round(zoom / snap) * snap;

  if (Math.abs(zoom - nearest) < 0.1 * snap || Math.abs(grown) < 0.05) {
    return zoom;
  }

  const from = zoom - grown;

  return (nearest - from) * Math.sign(grown) > 0.1 * snap
    ? nearest
    : snapGestureZoom(zoom, from, snap);
}

export function toStoreZoom(maplibreZoom: number, offset = 0): number {
  // Rounded so float error can't read as a zoom change.
  return Math.round((maplibreZoom + 1 - offset) * 1e9) / 1e9;
}

/**
 * The zoom offset now, read from the store where an effect or a handler can't
 * wait for a render.
 */
export function offsetNow(store: Store<RootState>): number {
  const { pixelExact, featureScale } = store.getState().map;

  return zoomGridOffset(pixelExact, featureScale);
}

/** Has MapLibre snap to the store's grid of `zoomSnap` steps, `offset` shifted. */
export function setMaplibreZoomSnap(
  map: RawMap,
  zoomSnap: number,
  offset: number,
): void {
  map.setZoomSnap(zoomSnap).setZoomSnapOffset(toMaplibreZoom(0, offset));
}

/**
 * Runs a camera call whose zoom is final: MapLibre would round it to the
 * gestures' step, which on the globe and at the lowest zoom it may be off.
 */
export function withoutZoomSnap<T>(map: RawMap, call: () => T): T {
  const snap = map.getZoomSnap();

  map.setZoomSnap(0);

  try {
    return call();
  } finally {
    map.setZoomSnap(snap);
  }
}

/** The least zoom the map can reach now: where the world fills the screen. */
export function lowestStoreZoom(map: RawMap, offset: number): number {
  return toStoreZoom(map.getMinZoom(true), offset);
}
