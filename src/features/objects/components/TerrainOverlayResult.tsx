import { useCssColor } from '@features/map/maplibre/overlays/cssColor.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { bandSlot } from '@features/map/maplibre/overlays/slots.js';
import { useFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer } from '@vis.gl/react-maplibre';
import { type ReactElement, useMemo } from 'react';

const SOURCE = 'fm-terrain-overlay';

export function TerrainOverlayResult(): ReactElement | null {
  const coordinates = useAppSelector(
    (state) => state.objects.route?.coordinates,
  );

  const marks = useAppSelector((state) => state.objects.marks);

  const featuresOpacity = useFeatureOpacity('objects');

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
    <PointsOverlay band="objects" id={SOURCE} data={data}>
      <Layer
        id={`${SOURCE}/route`}
        source={SOURCE}
        type="line"
        beforeId={bandSlot('objects', 'lines')}
        filter={['==', ['geometry-type'], 'LineString']}
        paint={{
          'line-color': danger,
          'line-width': 3,
          'line-opacity': featuresOpacity,
          // In line widths: 6 px dashes and gaps.
          'line-dasharray': [2, 2],
        }}
      />
    </PointsOverlay>
  );
}
