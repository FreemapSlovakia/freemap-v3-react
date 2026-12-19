import type { Marker } from 'maplibre-gl';
import { type RefObject, useEffect } from 'react';

// Not `touchstart`, from which the map starts a marker's drag.
const PRESSES = ['click', 'dblclick', 'contextmenu'];

/**
 * Keeps a marker's presses its own: it sits in the canvas container, whose
 * listeners would take them for presses on the map. Stopped at the marker's
 * element, after its own listeners there, which still run.
 */
export function useOwnPresses(
  ref: RefObject<Marker | null>,
  enabled = true,
): void {
  useEffect(() => {
    const element = ref.current?.getElement();

    if (!element || !enabled) {
      return;
    }

    const stop = (e: Event) => e.stopPropagation();

    for (const type of PRESSES) {
      element.addEventListener(type, stop);
    }

    return () => {
      for (const type of PRESSES) {
        element.removeEventListener(type, stop);
      }
    };
  }, [ref, enabled]);
}
