import {
  duringProgrammaticMove,
  isProgrammaticMove,
} from '@features/map/moveOrigin.js';
import { steppedZoom } from '@features/map/zoomStep.js';
import { nearLon, wrapLon } from '@shared/geoutils.js';
import type { LatLon } from '@shared/types/common.js';
import {
  type MapMouseEvent,
  MercatorCoordinate,
  type Map as RawMap,
} from 'maplibre-gl';
import { isClickThrough } from '../clickThrough.js';
import type { Bbox, MapController } from '../mapController.js';
import { restingLowestZoom } from '../zoomGrid.js';
import { onMapContextMenu } from './contextMenu.js';
import { onFrontOfGlobe } from './globe.js';
import {
  hitsInteractiveOverlay,
  interactiveFeatureAt,
  snapAt,
} from './overlays/overlayInteraction.js';
import {
  lowestStoreZoom,
  toMaplibreZoom,
  toStoreZoom,
  withoutZoomSnap,
} from './zoom.js';

// How far a tilted view's bounds reach, in screen sizes around the center.
const NEAR_SCREENS = 1.5;

// One movement for all `panTo` calls, as a held arrow key: no `moveend`
// between them.
const PAN_EASE_ID = 'fm-pan-by';

// Short enough to follow the pointer, long enough to reach the next move.
const PAN_EASE_MS = 80;

const STEP_ZOOM_MS = 250;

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

  const wrapped = nearLon(west, 0);

  return [wrapped, south, wrapped + width, north];
}

/**
 * The controller of a MapLibre map; `offset()` as for `toStoreZoom`, `snap()`
 * the zoom step in force at a zoom (`effectiveZoomSnap`).
 */
export function maplibreController(
  map: RawMap,
  offset: () => number,
  snap: (zoom: number) => number,
): MapController {
  // `panTo`'s movement runs; it ends, and the store syncs, at its `moveend`.
  let panning = false;

  // Where `stepZoom`'s ease is headed, so presses during it add up from there.
  let zoomTarget: number | undefined;

  // While `stepZoom` starts an ease, cutting its last one short.
  let startingZoom = false;

  map.on('moveend', () => {
    panning = false;

    if (!startingZoom) {
      zoomTarget = undefined;
    }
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

    snapAt: (point, skip, own) => snapAt(map, point, skip, own),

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

      const camera = withoutZoomSnap(map, () =>
        map.cameraForBounds(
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
        ),
      );

      if (camera?.zoom === undefined) {
        return undefined;
      }

      // Down onto the step: rounded to the nearer one by the store, the extent
      // might no longer fit.
      const fitted = toStoreZoom(camera.zoom, offset());

      const step = snap(fitted);

      const lowest = lowestStoreZoom(map, offset());

      const zoom = Math.max(
        step ? Math.floor(fitted / step + 1e-6) * step : fitted,
        options?.minZoom ?? Number.NEGATIVE_INFINITY,
        // MapLibre would raise it anyway, off the center computed for this.
        restingLowestZoom(lowest, snap(lowest)),
      );

      return { ...centerAt(toMaplibreZoom(zoom, offset())), zoom };
    },

    turn: (view) => {
      map.jumpTo(view);
    },

    onClick: (fn) => {
      // On the map itself: not on a feature taking the click.
      const onMapClick = (e: MapMouseEvent) => {
        const through = isClickThrough(e.originalEvent);

        if (through || !hitsInteractiveOverlay(map, e.point)) {
          const unwrapped = { lat: e.lngLat.lat, lon: e.lngLat.lng };

          fn({
            point: e.point,
            at: wrapLon(unwrapped),
            unwrapped,
            event: e.originalEvent,
            feature: through ? interactiveFeatureAt(map, e.point) : undefined,
          });
        }
      };

      map.on('click', onMapClick);

      return () => {
        map.off('click', onMapClick);
      };
    },

    onContextMenu: (fn) => onMapContextMenu(map, fn),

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

    stepZoom: (direction) => {
      const from = zoomTarget ?? toStoreZoom(map.getZoom(), offset());

      const lowest = lowestStoreZoom(map, offset());

      const zoom = Math.min(
        toStoreZoom(map.getMaxZoom(), offset()),
        Math.max(
          restingLowestZoom(lowest, snap(lowest)),
          steppedZoom(from, direction),
        ),
      );

      // At a limit, which away from the equator the globe's wheel zooms past.
      if ((zoom - from) * direction < 1e-6) {
        return false;
      }

      zoomTarget = zoom;

      startingZoom = true;

      // The cut-short ease's `moveend` is no gesture's end. With no pointer
      // event, the store's sync keeps GPS following on.
      // TODO a `mapRefocus` moving the center during the ease (an arrow key)
      // jumps back to the store's zoom, as during the wheel's.
      try {
        duringProgrammaticMove(() =>
          withoutZoomSnap(map, () =>
            map.easeTo({
              zoom: toMaplibreZoom(zoom, offset()),
              duration: STEP_ZOOM_MS,
            }),
          ),
        );
      } finally {
        startingZoom = false;
      }

      // Reduced motion ends the ease at once, its `moveend` taken for the app's.
      if (!map.isMoving()) {
        map.fire('moveend');
      }

      return true;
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
