import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { FaCamera } from 'react-icons/fa';

/** `GalleryResult` on the MapLibre map. */
export function MaplibreGalleryResult(): ReactElement | null {
  const image = useAppSelector((state) => state.gallery.image);

  const showPosition = useAppSelector((state) => state.gallery.showPosition);

  return showPosition && image ? (
    <MapPin
      lat={image.lat}
      lon={image.lon}
      zIndex={1}
      icon={{ faIcon: <FaCamera /> }}
    />
  ) : null;
}
