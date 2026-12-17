import type { RootState } from '@app/store/store.js';
import { bearingTo } from '@shared/geoutils.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import { useEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { dragRotateOptions, effectiveDragRotation } from '../dragRotate.js';
import { setMapDragging } from './dragState.js';

/** Travel that tells a swing from a press through the shape. */
const CLICK_SLOP_PX = 3;

type Options = {
  /** The apex the bearing is taken from; no swing without one. */
  from: LatLon | null;
  onStart?: () => void;
  /** Each move, with the bearing from `from` to the pointer. */
  onMove: (azimuth: number) => void;
  /** The bearing let go at, or null for a press that didn't travel. */
  onEnd: (azimuth: number | null) => void;
};

/**
 * Swings a wedge about its apex: listen on the element holding the grab shape
 * (the returned ref). The press reaches the map, so one that doesn't travel
 * stays a click on it; a swing holds the map's gestures off, follows the
 * pointer captured however far it runs off the shape, and eats its own click.
 */
export function useSwing(
  options: Options,
): (element: HTMLElement | null) => void {
  const map = useMap().current?.getMap();

  const store = useStore<RootState>();

  const [element, setElement] = useState<HTMLElement | null>(null);

  // Read in the gesture, so new callbacks don't drop a swing in flight.
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const el = element;

    if (!el || !map) {
      return;
    }

    /** Whether the swing that just ended owes the map a click it must not get. */
    let swung = false;

    // Cleared by the next press, so a swing whose click never comes cannot
    // swallow a later one.
    const swallowSwungClick = (e: MouseEvent) => {
      if (swung) {
        swung = false;

        e.stopPropagation();

        e.preventDefault();
      }
    };

    const bearing = (from: LatLon, e: PointerEvent) => {
      const rect = map.getCanvasContainer().getBoundingClientRect();

      const { lat, lng } = map.unproject([
        e.clientX - rect.left,
        e.clientY - rect.top,
      ]);

      return bearingTo(from, { lat, lon: lng });
    };

    // Held off before the `mousedown` that would start one.
    const gestures = [map.dragPan, map.dragRotate, map.touchZoomRotate];

    /** Ends the swing in flight without a verdict, as when the shape goes. */
    let endSwing: (() => void) | undefined;

    const handleDown = (e: PointerEvent) => {
      const { from } = optionsRef.current;

      // A right or Ctrl press rotates the map, and isn't a swing.
      if (!from || e.button !== 0 || e.ctrlKey) {
        return;
      }

      endSwing?.();

      swung = false;

      setMapDragging(true);

      const held = gestures.filter((gesture) => gesture.isEnabled());

      for (const gesture of held) {
        gesture.disable();
      }

      const startedAt = { x: e.clientX, y: e.clientY };

      el.setPointerCapture(e.pointerId);

      optionsRef.current.onStart?.();

      const handleMove = (move: PointerEvent) =>
        optionsRef.current.onMove(bearing(from, move));

      const end = () => {
        endSwing = undefined;

        setMapDragging(false);

        el.removeEventListener('pointermove', handleMove);

        el.removeEventListener('pointerup', handleUp);

        el.removeEventListener('pointercancel', handleUp);

        for (const gesture of held) {
          // A plain `enable()` would drop how a right-drag turns the map.
          if (gesture === map.dragRotate) {
            map.dragRotate.enable(
              dragRotateOptions(effectiveDragRotation(store.getState().map)),
            );
          } else {
            gesture.enable();
          }
        }
      };

      const handleUp = (up: PointerEvent) => {
        end();

        swung =
          Math.abs(up.clientX - startedAt.x) > CLICK_SLOP_PX ||
          Math.abs(up.clientY - startedAt.y) > CLICK_SLOP_PX;

        optionsRef.current.onEnd(swung ? bearing(from, up) : null);
      };

      endSwing = () => {
        end();

        optionsRef.current.onEnd(null);
      };

      el.addEventListener('pointermove', handleMove);

      el.addEventListener('pointerup', handleUp);

      el.addEventListener('pointercancel', handleUp);
    };

    el.addEventListener('pointerdown', handleDown);

    el.addEventListener('click', swallowSwungClick, true);

    return () => {
      endSwing?.();

      el.removeEventListener('pointerdown', handleDown);

      el.removeEventListener('click', swallowSwungClick, true);
    };
  }, [map, element, store]);

  return setElement;
}
