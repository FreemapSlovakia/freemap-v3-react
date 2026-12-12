import { showGalleryPickerSelector } from '@app/store/selectors.js';
import { hitsInteractiveOverlay } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { MapMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { colorizeField, marbleColor, marbleSortKey } from '../galleryStyle.js';
import { createFilter, GALLERY_SOURCES } from '../galleryUtils.js';
import { galleryRequestImages } from '../model/actions.js';
import {
  attachMarbleImages,
  MARBLE_IMAGES,
  MARBLE_RADIUS,
  WEDGE_IMAGE,
} from './marbleImages.js';

const SOURCE = 'fm-gallery';

const PICKER = 'fm-gallery-picker';

const PAGE_LOADED = Date.now();

/** The tiles' path, which `transformRequest` sends a signed-in user's token to. */
export const GALLERY_TILES_URL = `${process.env['API_URL']}/gallery/picture-tiles/`;

// A marble's outer radius at full size, from Leaflet's zoom 12; three quarters
// of it at 10, where photos crowd.
const FULL_RADIUS = 4;

const LOW_ZOOM_SCALE = 0.75;

/** The photos layer (`I`) on the MapLibre map, from the API's vector tiles. */
export function MaplibreGalleryLayer({
  opacity,
}: {
  opacity: number;
}): ReactElement | null {
  const map = useMap().current?.getMap();

  const filter = useAppSelector((state) => state.gallerySettings.filter);

  const colorizeBy = useAppSelector(
    (state) => state.gallerySettings.colorizeBy,
  );

  const showDirection = useAppSelector(
    (state) => state.gallerySettings.showDirection,
  );

  const dirtySeq = useAppSelector((state) => state.gallery.dirtySeq);

  const myUserId = useAppSelector((state) => state.auth.user?.id ?? null);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  useEffect(() => map && attachMarbleImages(map), [map]);

  const sources = filter.sources ?? GALLERY_SOURCES;

  // The filter, the fields the colouring needs, and what makes a tile stale: a
  // photo changed, or another user's own private ones.
  const tiles = useMemo(() => {
    const sp = new URLSearchParams();

    for (const [k, v] of Object.entries(createFilter(filter))) {
      for (const item of Array.isArray(v) ? v : v == null ? [] : [v]) {
        sp.append(k, String(item));
      }
    }

    sp.append('fields', 'pano');

    sp.append('fields', 'azimuth');

    const field = colorizeField(colorizeBy);

    if (field) {
      sp.append('fields', field);
    }

    // The page's own, as the counter restarts on every load while a changed
    // tile may still be cached under the same number.
    sp.set('seq', `${PAGE_LOADED}.${dirtySeq ?? 0}`);

    sp.set('u', String(myUserId ?? ''));

    return [`${GALLERY_TILES_URL}{z}/{x}/{y}.mvt?${sp}`];
  }, [filter, colorizeBy, dirtySeq, myUserId]);

  // A Date per render would restyle the layer on every one.
  const [now] = useState(() => Date.now() / 1000);

  const fill = useMemo(
    () => marbleColor(colorizeBy, { now, myUserId }),
    [colorizeBy, now, myUserId],
  );

  const sortKey = useMemo(
    () => marbleSortKey(colorizeBy, myUserId),
    [colorizeBy, myUserId],
  );

  const alpha = opacity * featuresOpacity;

  // An empty `sources` reads server-side as every source.
  if (sources.length === 0) {
    return null;
  }

  return (
    <>
      <Source
        // A new URL, a new source: MapLibre keeps a source's tiles otherwise.
        key={tiles[0]}
        id={SOURCE}
        type="vector"
        tiles={tiles}
        // From Leaflet's zoom 10, MapLibre's 9: a vector tile is 512 px, so
        // its zoom is the map's, one under Leaflet's (`toMaplibreZoom`).
        minzoom={9}
        maxzoom={14}
      >
        {showDirection && (
          <Layer
            id={`${SOURCE}/direction`}
            type="symbol"
            source-layer="pictures"
            beforeId={SLOTS.halo}
            // Leaflet's zoom 14.
            minzoom={13}
            filter={['has', 'azimuth']}
            layout={{
              'icon-image': WEDGE_IMAGE,
              'icon-rotate': ['get', 'azimuth'],
              'icon-rotation-alignment': 'map',
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
            }}
            paint={{ 'icon-opacity': alpha }}
          />
        )}

        <Layer
          id={`${SOURCE}/marbles`}
          type="symbol"
          source-layer="pictures"
          beforeId={SLOTS.halo}
          layout={{
            // Round our own photo, square a Commons one, wide a panorama.
            'icon-image': [
              'case',
              ['==', ['get', 'source'], 1],
              MARBLE_IMAGES.square,
              ['==', ['get', 'pano'], true],
              MARBLE_IMAGES.panorama,
              MARBLE_IMAGES.circle,
            ],
            // Sized by Leaflet's zoom, one over the map's.
            'icon-size': [
              'interpolate',
              ['linear'],
              ['zoom'],
              9,
              (FULL_RADIUS * LOW_ZOOM_SCALE) / MARBLE_RADIUS,
              11,
              FULL_RADIUS / MARBLE_RADIUS,
            ],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'symbol-sort-key': sortKey,
          }}
          paint={{
            'icon-color': fill,
            'icon-halo-color': '#000',
            // The outline thinner with it, as Leaflet's stroke.
            'icon-halo-width': [
              'interpolate',
              ['linear'],
              ['zoom'],
              9,
              LOW_ZOOM_SCALE,
              11,
              1,
            ],
            'icon-opacity': alpha,
          }}
        />
      </Source>

      <GalleryPicker />
    </>
  );
}

/**
 * A map click asks for the photos around it, as `GalleryPicker`: the circle
 * under the pointer is how far.
 */
function GalleryPicker(): ReactElement | null {
  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const shows = useAppSelector(showGalleryPickerSelector);

  const zoom = useAppSelector((state) => state.map.zoom);

  const [at, setAt] = useState<[number, number]>();

  useEffect(() => {
    if (!map || !shows) {
      setAt(undefined);

      return;
    }

    const onClick = ({ lngLat, point }: MapMouseEvent) => {
      if (!window.preventMapClick && !hitsInteractiveOverlay(map, point)) {
        dispatch(galleryRequestImages({ lat: lngLat.lat, lon: lngLat.lng }));
      }
    };

    const onMove = ({ lngLat }: MapMouseEvent) =>
      setAt([lngLat.lng, lngLat.lat]);

    const onOut = () => setAt(undefined);

    map.on('click', onClick);

    map.on('mousemove', onMove);

    map.on('mouseout', onOut);

    return () => {
      map.off('click', onClick);

      map.off('mousemove', onMove);

      map.off('mouseout', onOut);
    };
  }, [map, shows, dispatch]);

  const data = useMemo(
    () => at && circleAround(at, 5000 / 2 ** zoom),
    [at, zoom],
  );

  return data ? (
    <Source id={PICKER} type="geojson" data={data}>
      <Layer
        id={PICKER}
        type="fill"
        beforeId={SLOTS.lines}
        paint={{ 'fill-color': '#3388ff', 'fill-opacity': 0.2 }}
      />
    </Source>
  ) : null;
}

/** A circle of `km` around a point, small enough to treat the ground as flat. */
function circleAround([lon, lat]: [number, number], km: number) {
  const dLat = km / 111.32;

  const dLon = dLat / Math.cos((lat * Math.PI) / 180);

  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;

    return [lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)];
  });

  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [ring] },
  };
}
