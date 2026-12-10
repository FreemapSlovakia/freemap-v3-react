import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { mapPromise } from '../../hooks/leafletElementHolder.js';
import { mapEngine } from '../../mapEngine.js';
import { duringProgrammaticMove, isMapSync } from '../../moveOrigin.js';
import { mapZoomOf } from '../../shiftZoomGrid.js';
import { mapRefocus } from '../actions.js';

export const mapRefocusProcessor: Processor = {
  // Where the map is asked to be, and nothing else the slice holds.
  stateChangePredicate: ({ map: { lat, lon, zoom } }) =>
    `${lat},${lon},${zoom}`,
  handle: async ({ dispatch, getState }) => {
    // MapLibre's map follows the store itself (`MaplibreMap`), and awaiting
    // the Leaflet map there would never end, holding the progress indicator.
    if (mapEngine === 'maplibre') {
      return;
    }

    // Read before the await, while the dispatch that raised this is on the stack.
    const fromMap = isMapSync();

    const { zoom, lat, lon } = getState().map;

    const map = await mapPromise;

    // The map may have been unmounted (its container detached, panes removed)
    // while this async handler was pending; touching it would throw on the
    // missing _mapPane.
    if (!map.getContainer().isConnected) {
      return;
    }

    let fixedLon = lon;

    while (fixedLon < -180) {
      fixedLon += 360;
    }

    while (fixedLon > 180) {
      fixedLon -= 360;
    }

    if (fromMap && lon === fixedLon) {
      return;
    }

    // The store's zoom is a whole level where Leaflet's is shifted.
    const mapZoom = mapZoomOf(map, zoom);

    if (
      Math.abs(map.getZoom() - mapZoom) > 1e-9 ||
      map.getCenter().lat !== lat ||
      map.getCenter().lng !== fixedLon
    ) {
      const fixing = lon !== fixedLon;

      // Only the wrap fix names an animation, to suppress one: it would spin
      // the map the long way around the world to arrive where it already is.
      // Everywhere else Leaflet decides, and it declines for anything more than
      // a screen away — a jump to a searched place or a loaded track lands at
      // once instead of sliding the whole map pane across the continent.
      duringProgrammaticMove(() =>
        map.setView(
          [lat, fixedLon],
          mapZoom,
          fixing ? { animate: false } : undefined,
        ),
      );

      if (fixing) {
        dispatch(mapRefocus({ lon: fixedLon }));
      }
    }
  },
};
