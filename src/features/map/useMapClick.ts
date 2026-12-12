import type { LatLon } from '@shared/types/common.js';
import { useEffect, useRef } from 'react';
import { mapControllerPromise, type Point } from './mapController.js';

export type MapClick = { point: Point; at: LatLon; event: MouseEvent };

/**
 * Calls `fn` on a click on the map itself, in either engine, while `enabled`;
 * not on one ending a drag (`window.preventMapClick`).
 * Read at the click, so a new `fn` doesn't resubscribe.
 */
export function useMapClick(fn: (e: MapClick) => void, enabled = true): void {
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let off: (() => void) | undefined;

    let gone = false;

    mapControllerPromise.then((controller) => {
      if (!gone) {
        // Not the click a drop's release fires.
        off = controller.onClick((e) => {
          if (!window.preventMapClick) {
            fnRef.current(e);
          }
        });
      }
    });

    return () => {
      gone = true;

      off?.();
    };
  }, [enabled]);
}
