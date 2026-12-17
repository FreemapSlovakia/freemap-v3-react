import { isProgrammaticMove } from '@features/map/moveOrigin.js';
import { wrapLon } from '@shared/geoutils.js';
import type { LatLon } from '@shared/types/common.js';
import {
  type MapMouseEvent,
  type MapTouchEvent,
  MercatorCoordinate,
  type Map as RawMap,
} from 'maplibre-gl';
import type { Bbox, MapController } from '../mapController.js';
import { restingLowestZoom } from '../zoomGrid.js';
import { onFrontOfGlobe } from './globe.js';
import { hitsInteractiveOverlay } from './overlays/overlayInteraction.js';
import { lowestStoreZoom, toMaplibreZoom, toStoreZoom } from './zoom.js';

// How long a press is held to count as long, and how far the finger may move.
const LONG_PRESS_MS = 600;

const LONG_PRESS_TOLERANCE_PX = 15;

// How far a tilted view's bounds reach, in screen sizes around the center.
const NEAR_SCREENS = 1.5;

// One movement for all `panTo` calls, as a held arrow key: no `moveend`
// between them.
const PAN_EASE_ID = 'fm-pan-by';

// Short enough to follow the pointer, long enough to reach the next move.
const PAN_EASE_MS = 80;

/**
 * What the map shows, as every query that takes a bbox asks for it: its west
 * onto ±180° as the center is wrapped (a view across the antimeridian keeps
 * its east past 180°), and tilted, only what is near, as the view itself
 * reaches the horizon.
 */
export function viewBounds(map: RawMap): Bbox {
  let [west, south, east, north]: Bbox = [0, 0, 0, 0];

  if (map.getPitch() > 0) {
    // The screen's size around the center as if flat, at its zoom.
    const container = map.getContainer();

    const worldSize = 512 * 2 ** map.getZoom();

    const half =
      (NEAR_SCREENS * Math.max(container.clientWidth, container.clientHeight)) /
      2 /
      worldSize;

    const c = MercatorCoordinate.fromLngLat(map.getCenter().wrap());

    ({ lng: west, lat: south } = new MercatorCoordinate(
      c.x - half,
      Math.min(1, c.y + half),
    ).toLngLat());

    ({ lng: east, lat: north } = new MercatorCoordinate(
      c.x + half,
      Math.max(0, c.y - half),
    ).toLngLat());
  } else {
    const b = map.getBounds();

    [west, south, east, north] = [
      b.getWest(),
      b.getSouth(),
      b.getEast(),
      b.getNorth(),
    ];
  }

  const width = east - west;

  if (width >= 360) {
    return [-180, south, 180, north];
  }

  const wrapped = ((((west + 180) % 360) + 360) % 360) - 180;

  return [wrapped, south, wrapped + width, north];
}

/**
 * The controller of a MapLibre map; `offset()` as for `toStoreZoom`, `snap()`
 * the zoom step in force (`effectiveZoomSnap`).
 */
export function maplibreController(
  map: RawMap,
  offset: () => number,
  snap: () => number,
): MapController {
  // `panTo`'s movement runs; it ends, and the store syncs, at its `moveend`.
  let panning = false;

  map.on('moveend', () => {
    panning = false;
  });

  // A position on the world copy nearest the map's own center, which stays
  // unwrapped after a pan across the antimeridian.
  const nearCopy = ({ lat, lon }: LatLon): [number, number] => [
    lon + 360 * Math.round((map.getCenter().lng - lon) / 360),
    lat,
  ];

  // An offset turned from screen into world pixels by the bearing.
  const turned = (x: number, y: number) => {
    const bearing = (map.getBearing() * Math.PI) / 180;

    return {
      x: x * Math.cos(bearing) - y * Math.sin(bearing),
      y: x * Math.sin(bearing) + y * Math.cos(bearing),
    };
  };

  return {
    container: () => map.getContainer(),

    bounds: () => viewBounds(map),

    center: () => {
      const { lat, lng } = map.getCenter().wrap();

      return { lat, lon: lng };
    },

    zoom: () => toStoreZoom(map.getZoom(), offset()),

    bearing: () => map.getBearing(),

    pitch: () => map.getPitch(),

    minZoom: () => lowestStoreZoom(map, offset()),

    maxZoom: () => toStoreZoom(map.getMaxZoom(), offset()),

    size: () => {
      const canvas = map.getContainer();

      return { x: canvas.clientWidth, y: canvas.clientHeight };
    },

    toPoint: (at) => {
      const { x, y } = map.project(nearCopy(at));

      return { x, y };
    },

    toLatLon: ({ x, y }) => {
      const { lat, lng } = map.unproject([x, y]);

      return { lat, lon: lng };
    },

    centerMovedBy: ({ x, y }) => {
      const worldSize = 512 * 2 ** map.getZoom();

      const c = MercatorCoordinate.fromLngLat(map.getCenter());

      const by = turned(x, y);

      const { lat, lng } = new MercatorCoordinate(
        c.x + by.x / worldSize,
        Math.min(1, Math.max(0, c.y + by.y / worldSize)),
      ).toLngLat();

      return { lat, lon: lng };
    },

    isVisible: (at) => {
      const near = nearCopy(at);

      const { x, y } = map.project(near);

      const container = map.getContainer();

      if (
        x < 0 ||
        y < 0 ||
        x > container.clientWidth ||
        y > container.clientHeight
      ) {
        return false;
      }

      return onFrontOfGlobe(map, near);
    },

    wholePixel: ({ lat, lon }, zoom) => {
      // World pixels at that zoom: MercatorCoordinate spans 0–1.
      const worldSize = 512 * 2 ** toMaplibreZoom(zoom, offset());

      const m = MercatorCoordinate.fromLngLat([lon, lat]);

      const { lat: snappedLat, lng } = new MercatorCoordinate(
        Math.round(m.x * worldSize) / worldSize,
        Math.round(m.y * worldSize) / worldSize,
      ).toLngLat();

      return { lat: snappedLat, lon: lng };
    },

    fitView: (bbox, options) => {
      const container = map.getContainer();

      const width = container.clientWidth;

      const height = container.clientHeight;

      const area = options?.area ?? { x: 0, y: 0, width, height };

      const padding = options?.padding ?? 0;

      if (
        options?.area &&
        (area.width <= 2 * padding || area.height <= 2 * padding)
      ) {
        return undefined;
      }

      // What lies outside the area counts as padding.
      const insets = {
        top: area.y + padding,
        left: area.x + padding,
        bottom: height - area.y - area.height + padding,
        right: width - area.x - area.width + padding,
      };

      // The center that puts the extent's projected middle (Mercator puts it
      // off the middle of its degrees) in the middle of the area, at a zoom.
      const centerAt = (mlZoom: number) => {
        const sw = MercatorCoordinate.fromLngLat([bbox[0], bbox[1]]);

        const ne = MercatorCoordinate.fromLngLat([bbox[2], bbox[3]]);

        const worldSize = 512 * 2 ** mlZoom;

        // The area's middle off the container's.
        const by = turned(
          area.x + area.width / 2 - width / 2,
          area.y + area.height / 2 - height / 2,
        );

        const { lat, lng } = new MercatorCoordinate(
          (sw.x + ne.x) / 2 - by.x / worldSize,
          (sw.y + ne.y) / 2 - by.y / worldSize,
        ).toLngLat();

        return { lat, lon: lng };
      };

      if (options?.keepZoom) {
        return centerAt(map.getZoom());
      }

      const camera = map.cameraForBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]],
        ],
        {
          padding: insets,
          bearing: map.getBearing(),
          ...(options?.maxZoom !== undefined && {
            maxZoom: toMaplibreZoom(options.maxZoom, offset()),
          }),
        },
      );

      if (camera?.zoom === undefined) {
        return undefined;
      }

      // Down onto the step: rounded to the nearer one by the store, the extent
      // might no longer fit.
      const step = snap();

      const fitted = toStoreZoom(camera.zoom, offset());

      const zoom = Math.max(
        step ? Math.floor(fitted / step + 1e-6) * step : fitted,
        options?.minZoom ?? Number.NEGATIVE_INFINITY,
        // MapLibre would raise it anyway, off the center computed for this.
        restingLowestZoom(lowestStoreZoom(map, offset()), step),
      );

      return { ...centerAt(toMaplibreZoom(zoom, offset())), zoom };
    },

    turn: (view) => {
      map.jumpTo(view);
    },

    onClick: (fn) => {
      // On the map itself: not on a feature taking the click.
      const onMapClick = (e: MapMouseEvent) => {
        if (!hitsInteractiveOverlay(map, e.point)) {
          const unwrapped = { lat: e.lngLat.lat, lon: e.lngLat.lng };

          fn({
            point: e.point,
            at: wrapLon(unwrapped),
            unwrapped,
            event: e.originalEvent,
          });
        }
      };

      map.on('click', onMapClick);

      return () => {
        map.off('click', onMapClick);
      };
    },

    onContextMenu: (fn) => {
      // A held finger is a long press: MapLibre raises no `contextmenu` for
      // one, and iOS sends none.
      let timer: number | undefined;

      let start: { x: number; y: number } | undefined;

      // The browser's own after a long press we took, if it sends one.
      let tookUntil = 0;

      // The held finger's press, which a feature's drag may have taken.
      let press: MapTouchEvent | undefined;

      const cancel = () => {
        window.clearTimeout(timer);

        timer = undefined;
      };

      const onContextMenu = (e: MapMouseEvent) => {
        // Android's own comes before the timer runs out: one menu, not two.
        cancel();

        if (Date.now() < tookUntil || press?.defaultPrevented) {
          // The DOM event's: MapLibre's own only stops its handlers.
          e.originalEvent.preventDefault();

          return;
        }

        fn({
          point: e.point,
          at: wrapLon({ lat: e.lngLat.lat, lon: e.lngLat.lng }),
          event: e.originalEvent,
        });
      };

      const onTouchStart = (e: MapTouchEvent) => {
        cancel();

        press = e;

        // A marker's press is its own: a drag starts there, or a swing.
        if (
          e.originalEvent.touches.length !== 1 ||
          (e.originalEvent.target as Element).closest?.('.maplibregl-marker')
        ) {
          return;
        }

        start = { x: e.point.x, y: e.point.y };

        const { point, lngLat, originalEvent } = e;

        timer = window.setTimeout(() => {
          timer = undefined;

          // A feature's drag took the press.
          if (e.defaultPrevented) {
            return;
          }

          tookUntil = Date.now() + 1000;

          fn({
            point,
            at: wrapLon({ lat: lngLat.lat, lon: lngLat.lng }),
            event: originalEvent,
          });
        }, LONG_PRESS_MS);
      };

      const onTouchMove = (e: MapTouchEvent) => {
        if (
          start &&
          Math.hypot(e.point.x - start.x, e.point.y - start.y) >
            LONG_PRESS_TOLERANCE_PX
        ) {
          cancel();
        }
      };

      map.on('contextmenu', onContextMenu);

      map.on('touchstart', onTouchStart);

      map.on('touchmove', onTouchMove);

      map.on('touchend', cancel);

      const forgetPress = () => {
        press = undefined;
      };

      map.on('mousedown', forgetPress);

      map.on('touchcancel', cancel);

      return () => {
        cancel();

        map.off('contextmenu', onContextMenu);

        map.off('touchstart', onTouchStart);

        map.off('touchmove', onTouchMove);

        map.off('touchend', cancel);

        map.off('mousedown', forgetPress);

        map.off('touchcancel', cancel);
      };
    },

    // Not `panTo`'s own movement, which would end at each move.
    stop: () => {
      if (!panning) {
        map.stop();
      }
    },

    zooming: () => map.isZooming(),

    panTo: (center) => {
      panning = true;

      map.easeTo({
        center: nearCopy(center),
        duration: PAN_EASE_MS,
        easing: (t) => t,
        easeId: PAN_EASE_ID,
        // Following the pointer, not an animation: reduced motion would end
        // the movement at each move.
        essential: true,
      });
    },

    onMoveEnd: (fn) => {
      map.on('moveend', fn);

      return () => {
        map.off('moveend', fn);
      };
    },

    // `move` fires on rotation and tilt too.
    onMove: (fn) => {
      // The wheel's own ease starts as the app's move, but carries its event.
      const onMapMove = (e: { originalEvent?: unknown }) =>
        fn(!isProgrammaticMove() || e.originalEvent !== undefined);

      map.on('move', onMapMove);

      return () => {
        map.off('move', onMapMove);
      };
    },
  };
}
