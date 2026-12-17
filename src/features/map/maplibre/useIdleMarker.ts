import type { Map as RawMap } from 'maplibre-gl';
import { useEffect } from 'react';

/**
 * `data-idle` on the map's element while MapLibre is idle (every tile in,
 * nothing moving), for scripts that capture the map, such as the manual's.
 */
export function useIdleMarker(map: RawMap | undefined): void {
  useEffect(() => {
    if (!map) {
      return;
    }

    const el = map.getContainer();

    const idle = () => {
      el.setAttribute('data-idle', '');
    };

    const busy = () => {
      el.removeAttribute('data-idle');
    };

    // Data that lands without a frame to draw it gets no `idle`; one is asked
    // for while busy.
    const data = () => {
      if (!el.hasAttribute('data-idle')) {
        map.triggerRepaint();
      }
    };

    map.on('idle', idle);

    map.on('dataloading', busy);

    map.on('movestart', busy);

    map.on('data', data);

    if (map.loaded() && !map.isMoving()) {
      idle();
    } else {
      map.triggerRepaint();
    }

    return () => {
      map.off('idle', idle);

      map.off('dataloading', busy);

      map.off('movestart', busy);

      map.off('data', data);

      busy();
    };
  }, [map]);
}
