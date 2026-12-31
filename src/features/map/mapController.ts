import type { LatLon } from '@shared/types/common.js';
import type { Position } from 'geojson';

export type Bbox = [west: number, south: number, east: number, north: number];

export type Point = { x: number; y: number };

/** A feature drawn on the map, by its source and `id` property. */
export type MapFeature = {
  source: string;
  id: string;
  /** Where it stands, if it is a point; on a line, the place nearest the pointer. */
  at?: LatLon;
  /** `at` is on a line or an outline. */
  onLine?: boolean;
  /** The place clicked, where the context menu took `at` instead. */
  clicked?: LatLon;
};

/** Lines to snap to, and how wide they are drawn. */
export type SnapLines = { lines: Position[][]; width: number };

export type MapClick = {
  point: Point;
  at: LatLon;
  /** `at` with its longitude past ±180° across the antimeridian, for lines. */
  unwrapped: LatLon;
  event: MouseEvent;
  /** What a Ctrl/Cmd+click went through (`isClickThrough`), if anything. */
  feature?: MapFeature;
};

export type MapContextMenuEvent = {
  /** The place on the marker or line under it, if any, else of the click. */
  point: Point;
  at: LatLon;
  /** As `MapClick`'s. */
  unwrapped: LatLon;
  event: Event;
  /** The feature under it that takes clicks, if any; none with Ctrl/Cmd. */
  feature?: MapFeature;
  /** Whether a plain click there goes to a feature rather than to the map. */
  takesClick: boolean;
};

export type FitOptions = {
  /** Free space to leave around the extent, in pixels on every side. */
  padding?: number;
  /** In the store's zoom, as every zoom here. */
  maxZoom?: number;
  /**
   * Zoom to keep even where the extent will not fit in it — for a layer that
   * draws nothing further out, arriving at its area is no use below this.
   */
  minZoom?: number;
  /** The part of the map to fit into, in container pixels; the whole map if unset. */
  area?: { x: number; y: number; width: number; height: number };
  /** Moves the center only. */
  keepZoom?: boolean;
};

/**
 * What code outside the map's components needs of the map. Zooms are the
 * store's; points are container pixels.
 */
export interface MapController {
  container(): HTMLElement;
  /** What is on screen now, which the store learns only once a move ends. */
  bounds(): Bbox;
  center(): LatLon;
  zoom(): number;
  /** As now, mid-gesture too, unlike the store's. */
  bearing(): number;
  pitch(): number;
  minZoom(): number;
  maxZoom(): number;
  size(): Point;
  toPoint(at: LatLon): Point;
  toLatLon(point: Point): LatLon;
  /**
   * The place on a feature near the point a new point there snaps to, on the
   * world copy in view; `skip` leaves features out, `own` adds lines.
   */
  snapAt(
    point: Point,
    skip: (feature: MapFeature) => boolean,
    own?: SnapLines,
  ): LatLon | undefined;
  /**
   * The center moved by screen pixels as if the map lay flat: tilted, the point
   * itself may be past the horizon, where `toLatLon` answers nonsense.
   */
  centerMovedBy(by: Point): LatLon;
  /**
   * Whether `at` is on screen; unlike `bounds()`, which on a rotated map takes
   * in the corners around the screen.
   */
  isVisible(at: LatLon): boolean;
  /**
   * `at` moved onto the whole world pixel at `zoom` (the store's), so a
   * position that moved by less than one doesn't nudge the map.
   */
  wholePixel(at: LatLon, zoom: number): LatLon;
  /** The view fitting `bbox`, or `undefined` where an `area` leaves no room. */
  fitView(
    bbox: Bbox,
    options?: FitOptions,
  ): (LatLon & { zoom?: number }) | undefined;
  /**
   * Calls `fn` on a click on the map itself, with where (in the container's
   * pixels) and the event; returns the undo.
   */
  onClick(fn: (e: MapClick) => void): () => void;
  /**
   * Calls `fn` on a right-click or a long press on the map, with where (in the
   * container's pixels) and the event; returns the undo. `fn` says whether it
   * opened a menu, which calls off a drag the press would start.
   */
  onContextMenu(fn: (e: MapContextMenuEvent) => boolean): () => void;
  /** Turns and tilts the map at once, as a hand on the compass does. */
  turn(view: { bearing?: number; pitch?: number }): void;
  /** Stops a running pan or zoom animation where it is. */
  stop(): void;
  /** Mid-zoom, while container points are off. */
  zooming(): boolean;
  /**
   * Moves the center to `center` without zooming, as a drag does, syncing the
   * store as the movement ends.
   */
  panTo(center: LatLon): void;
  /**
   * Eases a level in or out about the center, as the wheel zooms, syncing the
   * store as the movement ends; `false` at the map's limit.
   */
  stepZoom(direction: 1 | -1): boolean;
  /** Calls `fn` whenever a move ends; returns the undo. */
  onMoveEnd(fn: () => void): () => void;
  /**
   * Calls `fn` on every frame of a move, rotation and tilt included, with
   * whether a gesture makes it; returns the undo.
   */
  onMove(fn: (byGesture: boolean) => void): () => void;
}

type Listener = (controller: MapController | undefined) => void;

let current: MapController | undefined;

let resolveCurrent: ((controller: MapController) => void) | undefined;

const listeners = new Set<Listener>();

function pending() {
  const { promise, resolve } = Promise.withResolvers<MapController>();

  resolveCurrent = resolve;

  return promise;
}

/**
 * Resolves with the mounted map's controller. A map is recreated when settings
 * fixed at its creation change, so await this per use instead of keeping what
 * it resolved with.
 */
export let mapControllerPromise = pending();

/** The mounted map's controller, or `undefined` between mounts. */
export function getMapController(): MapController | undefined {
  return current;
}

/**
 * Binds to the current controller and every one after it: `bind` answers its
 * undo, called as its map goes and by the undo returned.
 */
export function onMapController(
  bind: (controller: MapController) => () => void,
): () => void {
  let undo: (() => void) | undefined;

  const listener: Listener = (controller) => {
    undo?.();

    undo = controller && bind(controller);
  };

  listeners.add(listener);

  if (current) {
    listener(current);
  }

  return () => {
    listeners.delete(listener);

    undo?.();
  };
}

/** Called by the map as it mounts, and with `undefined` as it goes. */
export function setMapController(controller: MapController | undefined): void {
  if (controller === current) {
    return;
  }

  current = controller;

  if (!controller) {
    // A gone map may still fire events, and one whose WebGL context is lost
    // throws from most methods.
    for (const fn of listeners) {
      fn(undefined);
    }

    // Awaiting during the gap gets the next map rather than the gone one; an
    // unresolved promise is kept for what awaited before the first mount.
    if (!resolveCurrent) {
      mapControllerPromise = pending();
    }

    return;
  }

  if (resolveCurrent) {
    resolveCurrent(controller);

    resolveCurrent = undefined;
  } else {
    mapControllerPromise = Promise.resolve(controller);
  }

  for (const fn of listeners) {
    fn(controller);
  }
}

/** The mounted map's controller where it can show `bbox`: finite, and mounted. */
export async function controllerToFit(
  bbox: Bbox,
): Promise<MapController | undefined> {
  if (!bbox.every((n) => Number.isFinite(n))) {
    return undefined;
  }

  const controller = await mapControllerPromise;

  return controller.container().isConnected ? controller : undefined;
}

/**
 * A bbox's corners: whether it is in view takes every one, as a rotated map
 * shows some without the others.
 */
export const bboxCorners = ([w, s, e, n]: Bbox): LatLon[] => [
  { lat: s, lon: w },
  { lat: s, lon: e },
  { lat: n, lon: w },
  { lat: n, lon: e },
];

/** Whether a point lies inside a bbox. */
export function bboxContains(bbox: Bbox, { lat, lon }: LatLon): boolean {
  // A view across the antimeridian has its east past 180°.
  const inLon =
    (lon >= bbox[0] && lon <= bbox[2]) ||
    (bbox[2] > 180 && lon + 360 <= bbox[2]);

  return inLon && lat >= bbox[1] && lat <= bbox[3];
}
