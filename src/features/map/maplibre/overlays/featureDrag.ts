import {
  pointerOwnedSelector,
  snappingSelector,
} from '@app/store/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { clamp } from '@shared/mathUtils.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { Position } from 'geojson';
import type {
  LngLat,
  MapLayerMouseEvent,
  MapLayerTouchEvent,
  Map as MaplibreMap,
  MapMouseEvent,
  MapTouchEvent,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { isSnapping } from '../../clickThrough.js';
import type { MapFeature, Point, SnapLines } from '../../mapController.js';
import {
  setMapDragging,
  setPendingDrag,
  swallowReleaseClick,
} from './dragState.js';
import { featuresAt, snapAt } from './overlayInteraction.js';

/** Travel that tells a drag from a click, as MapLibre's click tolerance. */
const DRAG_SLOP_PX = 3;

type Options = {
  /** The layers a drag starts on. */
  layers: string[];
  enabled: boolean;
  /** Layers over this one whose own press it gives way to. */
  yieldTo?: string[];
  /** Whether the feature with this `id` property may be dragged. */
  canDrag?: (id: string) => boolean;
  /** Once the press has travelled far enough to be a drag; `from` is where it began. */
  onStart?: (id: string, from: LatLon) => void;
  /** With the pointer's event, for its modifier keys. */
  onMove: (id: string, at: LatLon, event: MouseEvent | TouchEvent) => void;
  onDrop: (id: string, at: LatLon) => void;
  /**
   * The drag is over: right before `onDrop`, or without one, as a second finger
   * came or the hook went.
   */
  onEnd?: () => void;
  /**
   * Snaps the place to features but those this takes for the dragged `id`; not
   * with Ctrl or Cmd held, or the snapping toggled off.
   */
  skipSnap?: (id: string, feature: MapFeature) => boolean;
  /** Lines it snaps to as well, if any. */
  ownLines?: (id: string) => SnapLines | undefined;
  /** Whether it may snap to this very place; anywhere unless given. */
  canSnapTo?: (id: string, at: LatLon) => boolean;
  /** Drags while a mode owns the pointer, being that mode's own. */
  owned?: boolean;
};

const toAt = ({ lat, lng }: LngLat): LatLon => ({ lat, lon: lng });

/**
 * Drags a feature drawn by a layer, by mouse or one finger: the map's own pan
 * is prevented from the press, and a press that doesn't travel stays a click.
 */
export function useFeatureDrag(options: Options): void {
  const map = useMap().current?.getMap();

  // Others go click-through while a mode owns the pointer.
  const pointerOwned = useAppSelector(pointerOwnedSelector);

  const snapping = useAppSelector(snappingSelector);

  const enabled = options.enabled && (options.owned || !pointerOwned);

  // Read in the gesture, so new callbacks don't rebind the layers.
  const optionsRef = useRef({ ...options, enabled, snapping });

  useEffect(() => {
    optionsRef.current = { ...options, enabled, snapping };
  });

  const layersKey = options.layers.join('\n');

  useEffect(() => {
    if (!map) {
      return;
    }

    const layers = layersKey.split('\n');

    let endDrag: (() => void) | undefined;

    const handleDown = (e: MapLayerMouseEvent | MapLayerTouchEvent) => {
      const { enabled, canDrag, yieldTo } = optionsRef.current;

      // The topmost that may be dragged, if under one that may not.
      const hit = e.features?.find(
        ({ properties: { id } }) =>
          id !== undefined && (!canDrag || canDrag(String(id))),
      );

      if (
        !enabled ||
        // Another drag took it, or an HTML marker over the layer was pressed.
        e.defaultPrevented ||
        (e.originalEvent.target as Element).closest?.('.maplibregl-marker') ||
        (yieldTo && featuresAt(map, e.point, yieldTo).length > 0) ||
        !hit ||
        ('button' in e.originalEvent && e.originalEvent.button !== 0) ||
        ('touches' in e.originalEvent && e.originalEvent.touches.length !== 1)
      ) {
        return;
      }

      const featureId = String(hit.properties['id']);

      // No pan, rotation or pinch from this press.
      e.preventDefault();

      endDrag?.();

      // A point keeps where it was grabbed, not its anchor jumping to the
      // pointer; a line is dragged from the pointer.
      const { geometry } = hit;

      const anchor =
        geometry.type === 'Point'
          ? map.project(geometry.coordinates as [number, number])
          : e.point;

      const offset = { x: anchor.x - e.point.x, y: anchor.y - e.point.y };

      endDrag = startDrag(featureId, e.point, offset);
    };

    const startDrag = (id: string, from: Point, offset: Point) => {
      let last: LatLon | undefined;

      // A second finger calls the drag off: `point` is then the middle of all.
      const handleTouches = (e: MapTouchEvent) => {
        if (e.originalEvent.touches.length > 1) {
          end();
        }
      };

      const handleMove = (e: MapMouseEvent | MapTouchEvent) => {
        // One put down outside the map sends it no `touchstart`.
        if (
          'touches' in e.originalEvent &&
          e.originalEvent.touches.length > 1
        ) {
          end();

          return;
        }

        if (
          !last &&
          Math.hypot(e.point.x - from.x, e.point.y - from.y) < DRAG_SLOP_PX
        ) {
          return;
        }

        if (!last) {
          setPendingDrag(undefined);

          setMapDragging(true);

          optionsRef.current.onStart?.(
            id,
            toAt(map.unproject([from.x + offset.x, from.y + offset.y])),
          );
        }

        const point = { x: e.point.x + offset.x, y: e.point.y + offset.y };

        const { skipSnap, ownLines, canSnapTo, snapping } = optionsRef.current;

        const snap =
          skipSnap && isSnapping(snapping, e.originalEvent)
            ? snapAt(
                map,
                point,
                (feature) => skipSnap(id, feature),
                ownLines?.(id),
              )
            : undefined;

        last =
          snap && (canSnapTo?.(id, snap) ?? true)
            ? snap
            : toAt(map.unproject([point.x, point.y]));

        optionsRef.current.onMove(id, last, e.originalEvent);
      };

      const end = () => {
        map.off('mousemove', handleMove);

        map.off('touchmove', handleMove);

        map.off('touchstart', handleTouches);

        map.off('mouseup', handleUp);

        map.off('touchend', handleUp);

        map.off('touchcancel', handleUp);

        window.removeEventListener('mouseup', handleUp);

        endDrag = undefined;

        setPendingDrag(undefined);

        if (last) {
          setMapDragging(false);

          optionsRef.current.onEnd?.();
        }
      };

      let ended = false;

      const handleUp = () => {
        if (ended) {
          return;
        }

        ended = true;

        end();

        if (!last) {
          return;
        }

        // A touch's release carries no position: the last move's is the drop.
        optionsRef.current.onDrop(id, last);

        swallowReleaseClick();
      };

      map.on('mousemove', handleMove);

      map.on('touchmove', handleMove);

      map.on('touchstart', handleTouches);

      map.on('mouseup', handleUp);

      map.on('touchend', handleUp);

      map.on('touchcancel', handleUp);

      // The map hears no release outside it.
      window.addEventListener('mouseup', handleUp);

      setPendingDrag(end);

      return end;
    };

    map.on('mousedown', layers, handleDown);

    map.on('touchstart', layers, handleDown);

    return () => {
      endDrag?.();

      map.off('mousedown', layers, handleDown);

      map.off('touchstart', layers, handleDown);
    };
  }, [map, layersKey]);
}

/** The point of the segment `a`–`b` nearest to `point`, and how far it is. */
export function nearestOnSegment(
  point: Point,
  a: Point,
  b: Point,
): Point & { d: number } {
  const dx = b.x - a.x;

  const dy = b.y - a.y;

  const len = dx * dx + dy * dy;

  const t =
    len === 0
      ? 0
      : clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / len, 0, 1);

  const x = a.x + t * dx;

  const y = a.y + t * dy;

  return { x, y, d: Math.hypot(point.x - x, point.y - y) };
}

/** The point of the lines nearest to a screen point, on screen. */
export function nearestOnLines(
  map: MaplibreMap,
  lines: Position[][],
  point: Point,
): LatLon | null {
  let best: ReturnType<typeof nearestOnSegment> | null = null;

  for (const line of lines) {
    const points = line.map((at) => map.project(at as [number, number]));

    for (let i = 1; i < points.length; i++) {
      const nearest = nearestOnSegment(point, points[i - 1]!, points[i]!);

      if (!best || nearest.d < best.d) {
        best = nearest;
      }
    }
  }

  return best && toAt(map.unproject([best.x, best.y]));
}
