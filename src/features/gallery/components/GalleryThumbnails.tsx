import { useOverlayInteraction } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection, Point } from 'geojson';
import { type ReactElement, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import type { thinOrder } from '../galleryStyle.js';
import { galleryClear, galleryRequestImage } from '../model/actions.js';
import { pictureIdToPath } from '../pictureIdPath.js';
import {
  compareThumbnails,
  pickThumbnails,
  type ThumbnailCandidate,
} from '../thumbnailPicking.js';
import {
  createThumbnailImages,
  THUMBNAIL_HEIGHT,
  THUMBNAIL_OFFSET,
  THUMBNAIL_PADDING,
  THUMBNAIL_WIDTH,
  type ThumbnailImages,
} from './thumbnailImages.js';

const ID = 'fm-gallery-thumbnails';

// The store's zoom 14; below, they would stand for too few of the photos.
const MIN_ZOOM = 13;

const MAX_THUMBNAILS = 150;

type Thumbnails = FeatureCollection<Point, { id: string; icon: string }>;

const EMPTY: Thumbnails = { type: 'FeatureCollection', features: [] };

type Props = {
  /** The photos' vector source, drawn already. */
  photosSource: string;
  order: ReturnType<typeof thinOrder>;
  opacity: number;
  /** A click on one opens it. */
  interactive: boolean;
};

/** Thumbnails over the dots of as many photos as fit, the better rated first. */
export function GalleryThumbnails({
  photosSource,
  order,
  opacity,
  interactive,
}: Props): ReactElement {
  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const myUserId = useAppSelector((state) => state.auth.user?.id ?? null);

  const savedRotations = useAppSelector(
    (state) => state.gallery.savedRotations,
  );

  const [shown, setShown] = useState(EMPTY);

  const [images, setImages] = useState<ThumbnailImages>();

  useEffect(() => {
    if (!map) {
      return;
    }

    const created = createThumbnailImages(map);

    setImages(created);

    return () => {
      created.dispose();
    };
  }, [map]);

  useEffect(() => {
    if (!map || !images) {
      return;
    }

    const compare = compareThumbnails(order, myUserId);

    const urlOf = (id: number) =>
      `${process.env['API_URL']}/gallery/pictures/${pictureIdToPath(id)}/thumbnail` +
      // past the browser's copy of the unrotated image
      (savedRotations[id] ? `?t=${savedRotations[id].at}` : '');

    // The photos in view, the first to get a thumbnail first. Kept until the map
    // or its tiles change: a place may have tens of thousands.
    let inView: ThumbnailCandidate[] | undefined;

    let timer: number | undefined;

    let gone = false;

    const findInView = () => {
      const { clientWidth, clientHeight } = map.getContainer();

      const candidates = new Map<number, ThumbnailCandidate>();

      for (const { properties, geometry } of map.querySourceFeatures(
        photosSource,
        { sourceLayer: 'pictures' },
      )) {
        const id = Number(properties['id']);

        // A photo near a tile's edge is in both.
        if (geometry.type !== 'Point' || candidates.has(id)) {
          continue;
        }

        const [lon, lat] = geometry.coordinates as [number, number];

        const { x, y } = map.project([lon, lat]);

        if (
          x > -THUMBNAIL_WIDTH / 2 &&
          x < clientWidth + THUMBNAIL_WIDTH / 2 &&
          y > 0 &&
          y < clientHeight + THUMBNAIL_HEIGHT
        ) {
          candidates.set(id, { ...properties, id, lon, lat, x, y });
        }
      }

      return [...candidates.values()].sort(compare);
    };

    const pick = () => {
      // Picked from part of the tiles, they would change as the rest comes.
      if (
        map.getZoom() < MIN_ZOOM ||
        !map.getSource(photosSource) ||
        !map.isSourceLoaded(photosSource)
      ) {
        return;
      }

      // Not `??=`, for which the React Compiler would skip the component.
      inView = inView ?? findInView();

      const picked = pickThumbnails(
        // Lazily, as the picking ends long before thousands of them do.
        inView.values().filter(({ id }) => !images.isMissing(urlOf(id))),
        THUMBNAIL_WIDTH,
        THUMBNAIL_HEIGHT,
        MAX_THUMBNAILS,
      );

      images.want(
        picked.map(({ id }) => urlOf(id)),
        schedule,
      );

      setShown({
        type: 'FeatureCollection',
        features: picked
          .filter(({ id }) => images.ready(urlOf(id)))
          .map(({ id, lon, lat }) => ({
            type: 'Feature',
            properties: { id: String(id), icon: images.idOf(urlOf(id)) },
            geometry: { type: 'Point', coordinates: [lon, lat] },
          })),
      });
    };

    // Images come one by one, as tiles do. Picked again, as another photo takes
    // the place of one the API has no image of.
    const schedule = () => {
      // A load may settle after the cleanup, before the next run's first pick.
      if (timer === undefined && !gone) {
        timer = window.setTimeout(() => {
          timer = undefined;

          pick();
        }, 100);
      }
    };

    const onChange = () => {
      inView = undefined;

      schedule();
    };

    const onSourceData = (e: { sourceId?: string }) => {
      if (e.sourceId === photosSource) {
        onChange();
      }
    };

    map.on('moveend', onChange);

    map.on('sourcedata', onSourceData);

    schedule();

    return () => {
      gone = true;

      window.clearTimeout(timer);

      map.off('moveend', onChange);

      map.off('sourcedata', onSourceData);
    };
  }, [map, images, photosSource, order, myUserId, savedRotations]);

  useOverlayInteraction({
    layers: [ID],
    source: ID,
    hoverable: false,
    clickable: interactive,
    // Alone, unlike a dot's click, which opens all the photos around it.
    onClick(id) {
      // A map click that found no photos leaves its empty list behind.
      dispatch(galleryClear());

      dispatch(galleryRequestImage(Number(id)));
    },
  });

  return (
    <Source id={ID} type="geojson" data={shown} promoteId="id">
      <Layer
        id={ID}
        type="symbol"
        beforeId={SLOTS.photoThumbnails}
        minzoom={MIN_ZOOM}
        layout={{
          'icon-image': ['get', 'icon'],
          'icon-anchor': 'bottom',
          'icon-offset': THUMBNAIL_OFFSET,
          'icon-padding': THUMBNAIL_PADDING,
          // As the dots: overlapping while the map moves, but not past the
          // horizon.
          'icon-overlap': 'cooperative',
          'icon-ignore-placement': true,
        }}
        paint={{ 'icon-opacity': opacity }}
      />
    </Source>
  );
}
