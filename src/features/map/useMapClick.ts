import { useEffect, useRef } from 'react';
import { type MapClick, mapControllerPromise } from './mapController.js';

/**
 * Calls `fn` on a click on the map itself while `enabled`;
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
