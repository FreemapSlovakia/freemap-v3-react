import { useCssColor } from '@features/map/maplibre/overlays/cssColor.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer } from '@vis.gl/react-maplibre';
import { type ReactElement, useMemo } from 'react';

const SOURCE = 'fm-terrain-overlay';

const ignoreClick = () => {};

/** `TerrainOverlayResult` on the MapLibre map. */
export function MaplibreTerrainOverlayResult(): ReactElement | null {
  const coordinates = useAppSelector(
    (state) => state.objects.route?.coordinates,
  );

  const marks = useAppSelector((state) => state.objects.marks);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const danger = useCssColor('--bs-danger', '#dc3545');

  const data = useMemo(
    (): PointCollection => ({
      type: 'FeatureCollection',
      features: [
        ...(coordinates
          ? [
              {
                type: 'Feature' as const,
                geometry: {
                  type: 'LineString' as const,
                  coordinates: coordinates.map(([lat, lon]) => [lon, lat]),
                },
                properties: { id: 'route', shape: 'none' as const },
              },
            ]
          : []),
        ...Object.entries(marks).flatMap(([kind, mark]) => {
          const icon = markerImageId({ poi: mark.poi });

          return icon
            ? [
                {
                  type: 'Feature' as const,
                  geometry: {
                    type: 'Point' as const,
                    coordinates: [mark.lon, mark.lat],
                  },
                  properties: { id: kind, icon, shape: 'pin' as const },
                },
              ]
            : [];
        }),
      ],
    }),
    [coordinates, marks],
  );

  if (!data.features.length) {
    return null;
  }

  return (
    <PointsOverlay
      id={SOURCE}
      data={data}
      interactive={false}
      onClick={ignoreClick}
    >
      <Layer
        id={`${SOURCE}/route`}
        source={SOURCE}
        type="line"
        beforeId={SLOTS.lines}
        filter={['==', ['geometry-type'], 'LineString']}
        paint={{
          'line-color': danger,
          'line-width': 3,
          'line-opacity': featuresOpacity,
          // Leaflet's `6 6` in widths.
          'line-dasharray': [2, 2],
        }}
      />
    </PointsOverlay>
  );
}
