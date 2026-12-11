import type { LatLon } from '@shared/types/common.js';
import {
  type MapMouseEvent,
  MercatorCoordinate,
  type Map as RawMap,
} from 'maplibre-gl';
import type { Bbox, MapController } from '../mapController.js';
import { hitsInteractiveOverlay } from './overlays/overlayInteraction.js';
import { toMaplibreZoom, toStoreZoom } from './zoom.js';

// How far a tilted view's bounds reach, in screen sizes around the center.
const NEAR_SCREENS = 1.5;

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
  // A position on the world copy nearest the map's own center, which stays
  // unwrapped after a pan across the antimeridian.
  const nearCopy = ({ lat, lon }: LatLon): [number, number] => [
    lon + 360 * Math.round((map.getCenter().lng - lon) / 360),
    lat,
  ];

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

    minZoom: () => toStoreZoom(map.getMinZoom(), offset()),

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

    isVisible: (at) => {
      const { x, y } = map.project(nearCopy(at));

      const container = map.getContainer();

      return (
        x >= 0 &&
        y >= 0 &&
        x <= container.clientWidth &&
        y <= container.clientHeight
      );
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

        // The area's middle off the container's, turned from screen into
        // world pixels by the bearing.
        const dx = area.x + area.width / 2 - width / 2;

        const dy = area.y + area.height / 2 - height / 2;

        const bearing = (map.getBearing() * Math.PI) / 180;

        const wx = dx * Math.cos(bearing) - dy * Math.sin(bearing);

        const wy = dx * Math.sin(bearing) + dy * Math.cos(bearing);

        const { lat, lng } = new MercatorCoordinate(
          (sw.x + ne.x) / 2 - wx / worldSize,
          (sw.y + ne.y) / 2 - wy / worldSize,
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

      // Down onto the step, as Leaflet's `getBoundsZoom` goes: rounded to the
      // nearer one by the store, the extent might no longer fit.
      const step = snap();

      const fitted = toStoreZoom(camera.zoom, offset());

      const zoom = Math.max(
        step ? Math.floor(fitted / step + 1e-6) * step : fitted,
        options?.minZoom ?? Number.NEGATIVE_INFINITY,
      );

      return { ...centerAt(toMaplibreZoom(zoom, offset())), zoom };
    },

    onClick: (fn) => {
      // On the map itself: not on a feature taking the click.
      const onMapClick = (e: MapMouseEvent) => {
        if (!hitsInteractiveOverlay(map, e.point)) {
          fn();
        }
      };

      map.on('click', onMapClick);

      return () => {
        map.off('click', onMapClick);
      };
    },

    onMoveEnd: (fn) => {
      map.on('moveend', fn);

      return () => {
        map.off('moveend', fn);
      };
    },

    // `move` fires on rotation and tilt too.
    onMove: (fn) => {
      map.on('move', fn);

      return () => {
        map.off('move', fn);
      };
    },
  };
}
