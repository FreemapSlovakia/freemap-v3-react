import {
  type Map as LeafletMap,
  type LeafletMouseEvent,
  latLngBounds,
  type Point,
  point,
} from 'leaflet';
import type { MapController } from './mapController.js';
import { mapZoomOf, storeZoomOf } from './shiftZoomGrid.js';

// How often `panTo` syncs the store and loads tiles, which a hand drag does
// only on release; a `moveend` per pointer move rewrites the URL.
const PAN_SYNC_MS = 300;

// Private Leaflet members: what `Map.Drag` pans with, and its zoom-animation flag.
type MapInternals = LeafletMap & {
  _rawPanBy(offset: Point): void;
  _animatingZoom: boolean;
};

/** The controller of a Leaflet map. */
export function leafletController(map: LeafletMap): MapController {
  const internals = map as MapInternals;

  // The `moveend` owed to the `panTo` moves since the last one.
  let panSync: ReturnType<typeof setTimeout> | undefined;

  const endPan = () => {
    if (panSync !== undefined) {
      clearTimeout(panSync);

      panSync = undefined;

      // The removed map's listeners would throw.
      if (map.getContainer().isConnected) {
        map.fire('moveend');
      }
    }
  };

  return {
    container: () => map.getContainer(),

    bounds: () => {
      const b = map.getBounds();

      return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
    },

    center: () => {
      const { lat, lng } = map.getCenter();

      return { lat, lon: lng };
    },

    zoom: () => storeZoomOf(map),

    bearing: () => 0,

    pitch: () => 0,

    // Unshifted by `shiftZoomGrid`, so the store's already.
    minZoom: () => map.getMinZoom(),

    maxZoom: () => map.getMaxZoom(),

    size: () => map.getSize(),

    toPoint: ({ lat, lon }) => map.latLngToContainerPoint([lat, lon]),

    toLatLon: ({ x, y }) => {
      const { lat, lng } = map.containerPointToLatLng([x, y]);

      return { lat, lon: lng };
    },

    isVisible: ({ lat, lon }) => map.getBounds().contains([lat, lon]),

    wholePixel: ({ lat, lon }, storeZoom) => {
      const zoom = mapZoomOf(map, storeZoom);

      const latLng = map.unproject(map.project([lat, lon], zoom).round(), zoom);

      return { lat: latLng.lat, lon: latLng.lng };
    },

    fitView: (bbox, options) => {
      const size = map.getSize();

      const area = options?.area ?? {
        x: 0,
        y: 0,
        width: size.x,
        height: size.y,
      };

      const padding = options?.padding ?? 0;

      // A point fitted into nothing comes out at a NaN zoom.
      if (
        options?.area &&
        (area.width <= 2 * padding || area.height <= 2 * padding)
      ) {
        return undefined;
      }

      const bounds = latLngBounds([bbox[1], bbox[0]], [bbox[3], bbox[2]]);

      // What `fitBounds` works out; `getBoundsZoom` pads the whole map, so what
      // lies outside the area counts as padding.
      const zoom = options?.keepZoom
        ? map.getZoom()
        : Math.max(
            Math.min(
              map.getBoundsZoom(
                bounds,
                false,
                point(
                  size.x - area.width + padding * 2,
                  size.y - area.height + padding * 2,
                ),
              ),
              mapZoomOf(map, options?.maxZoom ?? Number.POSITIVE_INFINITY),
            ),
            mapZoomOf(map, options?.minZoom ?? Number.NEGATIVE_INFINITY),
          );

      // The extent's middle in projected pixels (Mercator puts it off the
      // middle of its degrees), placed in the middle of the area.
      const { lat, lng } = map.unproject(
        map
          .project(bounds.getSouthWest(), zoom)
          .add(map.project(bounds.getNorthEast(), zoom))
          .divideBy(2)
          .add(size.divideBy(2))
          .subtract(point(area.x + area.width / 2, area.y + area.height / 2)),
        zoom,
      );

      return options?.keepZoom
        ? { lat, lon: lng }
        : { lat, lon: lng, zoom: storeZoomOf(map, zoom) };
    },

    turn: () => {},

    // Not mid-`panTo`: Leaflet's `stop` sets the zoom, a move of its own.
    stop: () => {
      if (panSync === undefined) {
        map.stop();
      }
    },

    zooming: () => internals._animatingZoom,

    // What Leaflet's own drag does: `move` now, `moveend` (the store sync, the
    // tile loads on touch) batched.
    panTo: ({ lat, lon }) => {
      if (panSync === undefined) {
        map.fire('movestart');

        panSync = setTimeout(endPan, PAN_SYNC_MS);
      }

      internals._rawPanBy(
        map
          .latLngToContainerPoint([lat, lon])
          .subtract(map.getSize().divideBy(2)),
      );

      map.fire('move');
    },

    endPan,

    onClick: (fn) => {
      const handler = (e: LeafletMouseEvent) =>
        fn({
          point: e.containerPoint,
          at: { lat: e.latlng.lat, lon: e.latlng.lng },
          event: e.originalEvent,
        });

      map.on('click', handler);

      return () => {
        map.off('click', handler);
      };
    },

    onContextMenu: (fn) => {
      const handler = (e: LeafletMouseEvent) =>
        fn({
          point: e.containerPoint,
          at: { lat: e.latlng.lat, lon: e.latlng.lng },
          event: e.originalEvent,
        });

      map.on('contextmenu', handler);

      return () => {
        map.off('contextmenu', handler);
      };
    },

    onMoveEnd: (fn) => {
      map.on('moveend', fn);

      return () => {
        map.off('moveend', fn);
      };
    },

    onMove: (fn) => {
      map.on('move', fn);

      return () => {
        map.off('move', fn);
      };
    },
  };
}
