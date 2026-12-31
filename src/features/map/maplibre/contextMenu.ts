import { nearLon, wrapLon } from '@shared/geoutils.js';
import type { MapMouseEvent, MapTouchEvent, Map as RawMap } from 'maplibre-gl';
import { isClickThrough } from '../clickThrough.js';
import type { MapController, Point } from '../mapController.js';
import { callOffPendingDrag, hasPendingDrag } from './overlays/dragState.js';
import {
  hitsInteractiveOverlay,
  pointerFeatureAt,
} from './overlays/overlayInteraction.js';

// How long a press is held to count as long, and how far the finger may move.
const LONG_PRESS_MS = 600;

const LONG_PRESS_TOLERANCE_PX = 15;

/**
 * Calls `fn` on a right click or a long press, which is a held finger's:
 * MapLibre raises no `contextmenu` for one, and iOS sends none. Returns the
 * undo.
 */
export function onMapContextMenu(
  map: RawMap,
  fn: Parameters<MapController['onContextMenu']>[0],
): () => void {
  let timer: number | undefined;

  let start: { x: number; y: number } | undefined;

  // The browser's own after a long press we took, if it sends one.
  let tookUntil = 0;

  // The held finger's press, which a feature's drag may have taken.
  let press: MapTouchEvent | undefined;

  const call = (
    point: Point,
    { lat, lng }: { lat: number; lng: number },
    event: MouseEvent | TouchEvent,
  ) => {
    const feature = isClickThrough(event)
      ? undefined
      : pointerFeatureAt(map, point);

    // A marker stands for its own place, which its pin's head is well above, and
    // a line for the place on it; on the world copy clicked.
    const unwrapped = feature?.at
      ? { lat: feature.at.lat, lon: nearLon(feature.at.lon, lng) }
      : { lat, lon: lng };

    const opened = fn({
      point: feature?.at ? map.project(unwrapped) : point,
      at: wrapLon(unwrapped),
      unwrapped,
      event,
      feature: feature?.at
        ? { ...feature, clicked: { lat, lon: lng } }
        : feature,
      takesClick: hitsInteractiveOverlay(map, [point.x, point.y]),
    });

    if (opened) {
      callOffPendingDrag();
    }
  };

  // A press something took is not a long one, but a feature's that hasn't moved.
  const isTaken = (press: MapTouchEvent | undefined) =>
    press?.defaultPrevented === true && !hasPendingDrag();

  const cancel = () => {
    window.clearTimeout(timer);

    timer = undefined;
  };

  const onContextMenu = (e: MapMouseEvent) => {
    // Android's own comes before the timer runs out: one menu, not two.
    cancel();

    if (Date.now() < tookUntil || isTaken(press)) {
      // The DOM event's: MapLibre's own only stops its handlers.
      e.originalEvent.preventDefault();

      return;
    }

    call(e.point, e.lngLat, e.originalEvent);
  };

  const onTouchStart = (e: MapTouchEvent) => {
    cancel();

    press = e;

    // A marker's press is its own: a drag starts there, or a swing.
    if (
      e.originalEvent.touches.length !== 1 ||
      (e.originalEvent.target as Element).closest?.('.maplibregl-marker')
    ) {
      return;
    }

    start = { x: e.point.x, y: e.point.y };

    const { point, lngLat, originalEvent } = e;

    timer = window.setTimeout(() => {
      timer = undefined;

      if (isTaken(e)) {
        return;
      }

      tookUntil = Date.now() + 1000;

      call(point, lngLat, originalEvent);
    }, LONG_PRESS_MS);
  };

  const onTouchMove = (e: MapTouchEvent) => {
    if (
      start &&
      Math.hypot(e.point.x - start.x, e.point.y - start.y) >
        LONG_PRESS_TOLERANCE_PX
    ) {
      cancel();
    }
  };

  const forgetPress = () => {
    press = undefined;
  };

  map.on('contextmenu', onContextMenu);

  map.on('touchstart', onTouchStart);

  map.on('touchmove', onTouchMove);

  map.on('touchend', cancel);

  map.on('mousedown', forgetPress);

  map.on('touchcancel', cancel);

  return () => {
    cancel();

    map.off('contextmenu', onContextMenu);

    map.off('touchstart', onTouchStart);

    map.off('touchmove', onTouchMove);

    map.off('touchend', cancel);

    map.off('mousedown', forgetPress);

    map.off('touchcancel', cancel);
  };
}
