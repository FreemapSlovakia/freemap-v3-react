import type { RootState } from '@app/store/store.js';
import type { Map as RawMap } from 'maplibre-gl';
import type { Store } from 'redux';
import { zoomGridOffset } from '../zoomGrid.js';

/**
 * MapLibre counts zoom on a 512 px world, the store on a 256 px one (as tile
 * URLs do), so the same view is one level lower in MapLibre. Links keep the store's.
 * `offset` shifts MapLibre's zoom off whole levels, for pixel-exact tiles (see
 * `zoomGridOffset`).
 */
export function toMaplibreZoom(storeZoom: number, offset = 0): number {
  return storeZoom - 1 + offset;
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

export function toStoreZoom(maplibreZoom: number, offset = 0): number {
  // Rounded so float error can't read as a zoom change.
  return Math.round((maplibreZoom + 1 - offset) * 1e9) / 1e9;
}

/**
 * The zoom offset now, read from the store where an effect or a handler can't
 * wait for a render.
 */
export const offsetNow = (store: Store<RootState>): number =>
  zoomGridOffset(store.getState().map.pixelExact);

/**
 * The step MapLibre snaps to. The store's grid is its too, the two zooms being
 * a whole level apart; a shifted one it can't snap to, so `MapView` does.
 */
export const maplibreZoomSnap = (zoomSnap: number, offset: number): number =>
  offset ? 0 : zoomSnap;

/** The least zoom the map can reach now: where the world fills the screen. */
export function lowestStoreZoom(map: RawMap, offset: number): number {
  return toStoreZoom(map.getMinZoom(true), offset);
}
