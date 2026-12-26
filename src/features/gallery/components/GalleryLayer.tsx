import { showGalleryPickerSelector } from '@app/store/selectors.js';
import { areFeaturesHidden } from '@features/map/featuresOpacity.js';
import { CursorCircle } from '@features/map/maplibre/overlays/CursorCircle.js';
import { useMapClickLayer } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { bandPointsSlot } from '@features/map/maplibre/overlays/slots.js';
import { toMaplibreZoom } from '@features/map/maplibre/zoom.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { zoomGridOffset } from '@features/map/zoomGrid.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDevicePixelRatio } from '@shared/hooks/useDevicePixelRatio.js';
import photosBody from '@shared/mapLibrary/defs/photos.js';
import { objectToURLSearchParams } from '@shared/stringUtils.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  colorizeField,
  marbleColor,
  marbleSortKey,
  thinOrder,
} from '../galleryStyle.js';
import { createFilter, GALLERY_TILES_URL } from '../galleryUtils.js';
import { galleryRequestImages } from '../model/actions.js';
import { GalleryThumbnails } from './GalleryThumbnails.js';
import {
  attachMarbleImages,
  MARBLE_IMAGES,
  MARBLE_RADIUS,
  wedgeImageExpression,
} from './marbleImages.js';

const SOURCE = 'fm-gallery';

const MARBLES = `${SOURCE}/marbles`;

const PICKER = 'fm-gallery-picker';

const PAGE_LOADED = Date.now();

// A marble's outer radius at full size, from the store's zoom 12; three quarters
// of it at 10, where photos crowd.
const FULL_RADIUS = 4;

const LOW_ZOOM_SCALE = 0.75;

/** The photos layer (`I`) on the MapLibre map, from the API's vector tiles. */
export function GalleryLayer({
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

  const showThumbnails = useAppSelector(
    (state) => state.gallerySettings.showThumbnails,
  );

  const opensThumbnails = useAppSelector(showGalleryPickerSelector);

  const dirtySeq = useAppSelector((state) => state.gallery.dirtySeq);

  const myUserId = useAppSelector((state) => state.auth.user?.id ?? null);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  useEffect(() => map && attachMarbleImages(map), [map]);

  // The filter, the fields the colouring needs, and what makes a tile stale: a
  // photo changed, or another user's own private ones.
  const tiles = useMemo(() => {
    const sp = objectToURLSearchParams(createFilter(filter));

    const fields = new Set([
      'pano',
      'azimuth',
      'fov',
      colorizeField(colorizeBy),
      // The better rated get a thumbnail first.
      showThumbnails && 'rating',
    ]);

    for (const field of fields) {
      if (field) {
        sp.append('fields', field);
      }
    }

    // A dense tile would pass MapLibre's 32767 icons a layer and tile, and
    // most of its photos are hidden under others anyway.
    sp.set('thin', thinOrder(colorizeBy));

    // The page's own, as the counter restarts on every load while a changed
    // tile may still be cached under the same number.
    sp.set('seq', `${PAGE_LOADED}.${dirtySeq ?? 0}`);

    sp.set('u', String(myUserId ?? ''));

    return [`${GALLERY_TILES_URL}{z}/{x}/{y}.mvt?${sp}`];
  }, [filter, colorizeBy, showThumbnails, dirtySeq, myUserId]);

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

  const offset = zoomGridOffset(
    useAppSelector((state) => state.map.pixelExact),
    useDevicePixelRatio(),
  );

  const minZoom = toMaplibreZoom(photosBody.minZoom ?? 0, offset);

  // A vector tile is 512 px, so its zoom is the map's: 9 at the store's 10, or 8
  // where pixel-exact shifts it down. Not 8 always, or a tilted map would fetch
  // it for its far tiles.
  const sourceMinZoom = Math.floor(minZoom);

  // An empty `sources` reads server-side as every source.
  if (filter.sources?.length === 0) {
    return null;
  }

  return (
    <>
      <Source
        // A new URL or min zoom, a new source: MapLibre keeps the old otherwise.
        key={`${sourceMinZoom} ${tiles[0]}`}
        id={SOURCE}
        type="vector"
        tiles={tiles}
        // Else MapLibre, fading between zooms, takes a photo for another nearby.
        promoteId="id"
        minzoom={sourceMinZoom}
        maxzoom={14}
      >
        {showDirection && (
          <Layer
            id={`${SOURCE}/direction`}
            type="symbol"
            source-layer="pictures"
            beforeId={bandPointsSlot('I')}
            // The store's zoom 14.
            minzoom={13}
            filter={['has', 'azimuth']}
            layout={{
              'icon-image': wedgeImageExpression,
              'icon-rotate': ['get', 'azimuth'],
              'icon-rotation-alignment': 'map',
              'icon-overlap': 'cooperative',
              'icon-ignore-placement': true,
            }}
            paint={{ 'icon-opacity': alpha }}
          />
        )}

        <Layer
          id={MARBLES}
          type="symbol"
          source-layer="pictures"
          beforeId={bandPointsSlot('I')}
          minzoom={minZoom}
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
            // Sized by the store's zoom, one over the map's.
            'icon-size': [
              'interpolate',
              ['linear'],
              ['zoom'],
              9,
              (FULL_RADIUS * LOW_ZOOM_SCALE) / MARBLE_RADIUS,
              11,
              FULL_RADIUS / MARBLE_RADIUS,
            ],
            // Overlapping, but not past the horizon, where MapLibre hides
            // symbols as the drawn ground ends; `always` would show those.
            'icon-overlap': 'cooperative',
            'icon-ignore-placement': true,
            'symbol-sort-key': sortKey,
          }}
          paint={{
            'icon-color': fill,
            'icon-halo-color': '#000',
            // The outline thinner with it.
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

      {showThumbnails && (
        <GalleryThumbnails
          photosSource={SOURCE}
          order={thinOrder(colorizeBy)}
          opacity={alpha}
          interactive={opensThumbnails}
        />
      )}

      <GalleryPicker visible={!areFeaturesHidden(alpha)} />
    </>
  );
}

/**
 * A map click asks for the photos around it: the circle under the pointer is
 * how far.
 */
function GalleryPicker({
  visible,
}: {
  /** Whether the markers can be seen, to take a click from what they cover. */
  visible: boolean;
}): ReactElement | null {
  const dispatch = useDispatch();

  const shows = useAppSelector(showGalleryPickerSelector);

  const zoom = useAppSelector((state) => state.map.zoom);

  useMapClick(({ at }) => {
    dispatch(galleryRequestImages(at));
  }, shows);

  useMapClickLayer(MARBLES, shows && visible);

  return shows ? <CursorCircle id={PICKER} radius={5e6 / 2 ** zoom} /> : null;
}
