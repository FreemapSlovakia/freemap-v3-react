import { pointerOwnedSelector } from '@app/store/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMap } from '@vis.gl/react-maplibre';
import type {
  LngLat,
  MapLayerMouseEvent,
  MapLayerTouchEvent,
  Map as MaplibreMap,
  MapMouseEvent,
  MapTouchEvent,
  PointLike,
} from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { setMapDragging } from './dragState.js';

export type DragAt = { lat: number; lon: number };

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
  onStart?: (id: string, from: DragAt) => void;
  /** With the pointer's event, for its modifier keys. */
  onMove: (id: string, at: DragAt, event: MouseEvent | TouchEvent) => void;
  onDrop: (id: string, at: DragAt) => void;
  /** The drag ends without a drop: a second finger came, or the hook went. */
  onCancel?: () => void;
  /** Drags while a mode owns the pointer, being that mode's own. */
  owned?: boolean;
};

const toAt = ({ lat, lng }: LngLat): DragAt => ({ lat, lon: lng });

/**
 * Drags a feature drawn by a layer, by mouse or one finger: the map's own pan
 * is prevented from the press, and a press that doesn't travel stays a click.
 */
export function useFeatureDrag(options: Options): void {
  const map = useMap().current?.getMap();

  // Others go click-through while a mode owns the pointer.
  const pointerOwned = useAppSelector(pointerOwnedSelector);

  const enabled = options.enabled && (options.owned || !pointerOwned);

  // Read in the gesture, so new callbacks don't rebind the layers.
  const optionsRef = useRef({ ...options, enabled });

  useEffect(() => {
    optionsRef.current = { ...options, enabled };
  });

  const layersKey = options.layers.join('\n');

  useEffect(() => {
    if (!map) {
      return;
    }

    const layers = layersKey.split('\n');

    let endDrag: ((cancelled: boolean) => void) | undefined;

    const handleDown = (e: MapLayerMouseEvent | MapLayerTouchEvent) => {
      const { enabled, canDrag, yieldTo } = optionsRef.current;

      const id = e.features?.[0]?.properties?.['id'];

      if (
        !enabled ||
        // Another drag took it, or an HTML marker over the layer was pressed.
        e.defaultPrevented ||
        (e.originalEvent.target as Element).closest?.('.maplibregl-marker') ||
        (yieldTo &&
          map.queryRenderedFeatures(e.point, {
            layers: yieldTo.filter((layer) => map.getLayer(layer)),
          }).length > 0) ||
        id === undefined ||
        ('button' in e.originalEvent && e.originalEvent.button !== 0) ||
        ('touches' in e.originalEvent && e.originalEvent.touches.length !== 1)
      ) {
        return;
      }

      const featureId = String(id);

      if (canDrag && !canDrag(featureId)) {
        return;
      }

      // No pan, rotation or pinch from this press.
      e.preventDefault();

      endDrag?.(true);

      // A point keeps where it was grabbed, not its anchor jumping to the
      // pointer; a line is dragged from the pointer.
      const geometry = e.features?.[0]?.geometry;

      const anchor =
        geometry?.type === 'Point'
          ? map.project(geometry.coordinates as [number, number])
          : e.point;

      const offset = { x: anchor.x - e.point.x, y: anchor.y - e.point.y };

      endDrag = startDrag(map, featureId, e.point, offset, (cancelled) => {
        endDrag = undefined;

        if (cancelled) {
          optionsRef.current.onCancel?.();
        }
      });
    };

    const startDrag = (
      map: MaplibreMap,
      id: string,
      from: PointLike & { x: number; y: number },
      offset: { x: number; y: number },
      onEnd: (cancelled: boolean) => void,
    ) => {
      let last: DragAt | undefined;

      // A second finger calls the drag off: `point` is then the middle of all.
      const handleTouches = (e: MapTouchEvent) => {
        if (e.originalEvent.touches.length > 1) {
          end(true);
        }
      };

      const handleMove = (e: MapMouseEvent | MapTouchEvent) => {
        // One put down outside the map sends it no `touchstart`.
        if (
          'touches' in e.originalEvent &&
          e.originalEvent.touches.length > 1
        ) {
          end(true);

          return;
        }

        if (
          !last &&
          Math.hypot(e.point.x - from.x, e.point.y - from.y) < DRAG_SLOP_PX
        ) {
          return;
        }

        if (!last) {
          setMapDragging(true);

          optionsRef.current.onStart?.(
            id,
            toAt(map.unproject([from.x + offset.x, from.y + offset.y])),
          );
        }

        last = toAt(
          map.unproject([e.point.x + offset.x, e.point.y + offset.y]),
        );

        optionsRef.current.onMove(id, last, e.originalEvent);
      };

      const end = (cancelled: boolean) => {
        map.off('mousemove', handleMove);

        map.off('touchmove', handleMove);

        map.off('touchstart', handleTouches);

        map.off('mouseup', handleUp);

        map.off('touchend', handleUp);

        map.off('touchcancel', handleUp);

        window.removeEventListener('mouseup', handleUp);

        if (last) {
          setMapDragging(false);
        }

        onEnd(cancelled && last !== undefined);
      };

      let ended = false;

      const handleUp = () => {
        if (ended) {
          return;
        }

        ended = true;

        end(false);

        if (!last) {
          return;
        }

        // A touch's release carries no position: the last move's is the drop.
        optionsRef.current.onDrop(id, last);

        // The release fires a click on the map; it isn't one.
        window.preventMapClick = true;

        window.setTimeout(() => {
          window.preventMapClick = false;
        });
      };

      map.on('mousemove', handleMove);

      map.on('touchmove', handleMove);

      map.on('touchstart', handleTouches);

      map.on('mouseup', handleUp);

      map.on('touchend', handleUp);

      map.on('touchcancel', handleUp);

      // The map hears no release outside it.
      window.addEventListener('mouseup', handleUp);

      return end;
    };

    map.on('mousedown', layers, handleDown);

    map.on('touchstart', layers, handleDown);

    return () => {
      endDrag?.(true);

      map.off('mousedown', layers, handleDown);

      map.off('touchstart', layers, handleDown);
    };
  }, [map, layersKey]);
}

/** The point of a line's coordinates nearest to a screen point, on screen. */
export function nearestOnLine(
  map: MaplibreMap,
  coordinates: [number, number][],
  point: { x: number; y: number },
): DragAt | null {
  let best: { d: number; x: number; y: number } | null = null;

  for (let i = 1; i < coordinates.length; i++) {
    const a = map.project(coordinates[i - 1]!);

    const b = map.project(coordinates[i]!);

    const dx = b.x - a.x;

    const dy = b.y - a.y;

    const len = dx * dx + dy * dy;

    const t =
      len === 0
        ? 0
        : Math.max(
            0,
            Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / len),
          );

    const x = a.x + t * dx;

    const y = a.y + t * dy;

    const d = Math.hypot(point.x - x, point.y - y);

    if (!best || d < best.d) {
      best = { d, x, y };
    }
  }

  return best && toAt(map.unproject([best.x, best.y]));
}
