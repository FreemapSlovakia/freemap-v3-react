import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { type ReactElement, useMemo } from 'react';
import { FaCloudSun } from 'react-icons/fa';
import { parseWeatherPointId } from '../model/pointId.js';

const ICON = <FaCloudSun />;

const ignoreClick = () => {};

/** `WeatherResult` on the MapLibre map. */
export function MaplibreWeatherResult(): ReactElement | null {
  const id = useAppSelector((state) =>
    state.main.selection?.type === 'weather' ? state.main.selection.id : null,
  );

  const data = useMemo((): PointCollection | null => {
    const point = id === null ? undefined : parseWeatherPointId(id);

    const icon = point && markerImageId({ faIcon: ICON });

    return point && icon
      ? {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [point.lon, point.lat] },
              properties: { id: 'weather', icon, shape: 'pin' },
            },
          ],
        }
      : null;
  }, [id]);

  return data ? (
    <PointsOverlay
      id="fm-weather"
      data={data}
      interactive={false}
      onClick={ignoreClick}
    />
  ) : null;
}
