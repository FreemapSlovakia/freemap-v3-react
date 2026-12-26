import { openTool } from '@app/store/actions.js';
import { RANGE_LAYER } from '@features/elevationChart/rangeLayer.js';
import { useLayerOrder } from '@features/map/maplibre/overlays/layerOrder.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { bandSlot } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import { splitColorAlpha } from '@shared/colorAlpha.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer } from '@vis.gl/react-maplibre';
import { type ReactElement, useCallback, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { useRecorderLocationFeed } from '../hooks/useRecorderLocationFeed.js';
import { useRecorderWakeLock } from '../hooks/useRecorderWakeLock.js';
import {
  selectLatestRecorderPoint,
  selectRecorderLines,
} from '../model/selectors.js';

const SOURCE = 'fm-gps-recorder';

/**
 * The live track, a line per segment so a pause shows as a break, its newest
 * fix marked as its head; and the position feed and the screen wake lock a
 * recording brings.
 */
export default function GpsRecorderResult(): ReactElement | null {
  const dispatch = useDispatch();

  useRecorderLocationFeed();

  useRecorderWakeLock();

  const lines = useAppSelector(selectRecorderLines);

  const latest = useAppSelector(selectLatestRecorderPoint);

  const style = useAppSelector((state) => state.gpsRecorderSettings.style);

  const featuresOpacity = useFeatureOpacity('gps-recorder');

  useTerrainRestyle(SOURCE, JSON.stringify([style, featuresOpacity]));

  const data = useMemo(
    (): PointCollection => ({
      type: 'FeatureCollection',
      features: [
        ...lines
          .filter((line) => line.length > 1)
          .map((line) => ({
            type: 'Feature' as const,
            geometry: {
              type: 'LineString' as const,
              coordinates: line.map(({ lat, lon }) => [lon, lat]),
            },
            properties: { id: 'track', shape: 'none' as const },
          })),
        ...(latest
          ? [
              {
                type: 'Feature' as const,
                geometry: {
                  type: 'Point' as const,
                  coordinates: [latest.lon, latest.lat],
                },
                properties: { id: 'track', shape: 'none' as const },
              },
            ]
          : []),
      ],
    }),
    [lines, latest],
  );

  // Clicking the track opens the tool again, as a loaded track's opens import.
  const handleClick = useCallback(() => {
    dispatch(openTool('gps-recorder'));
  }, [dispatch]);

  const charted = useAppSelector(
    (state) => state.elevationChart.target?.type === 'gps-recorder',
  );

  useLayerOrder(
    charted ? [RANGE_LAYER, `${SOURCE}/line`] : [],
    bandSlot('gps-recorder', 'lines'),
  );

  if (!data.features.length) {
    return null;
  }

  const stroke = splitColorAlpha(style.color);

  const dash = lineDashArray(style.dashArray, style.width, style.lineCap);

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  return (
    <PointsOverlay
      id={SOURCE}
      band="gps-recorder"
      data={data}
      onClick={handleClick}
      hitLayers={[layer('line'), layer('head')]}
    >
      <Layer
        id={layer('line')}
        source={SOURCE}
        type="line"
        beforeId={bandSlot('gps-recorder', 'lines')}
        filter={['==', ['geometry-type'], 'LineString']}
        layout={{ 'line-cap': style.lineCap, 'line-join': style.lineJoin }}
        paint={{
          'line-color': stroke.color,
          'line-width': style.width,
          'line-opacity': stroke.opacity * featuresOpacity,
          ...(dash && { 'line-dasharray': dash }),
        }}
      />

      <Layer
        id={layer('head')}
        source={SOURCE}
        type="circle"
        beforeId={bandSlot('gps-recorder', 'over')}
        filter={['==', ['geometry-type'], 'Point']}
        paint={{
          'circle-radius': 5,
          'circle-color': '#fff',
          'circle-opacity': featuresOpacity,
          'circle-stroke-color': stroke.color,
          'circle-stroke-width': 2,
          'circle-stroke-opacity': stroke.opacity * featuresOpacity,
        }}
      />
    </PointsOverlay>
  );
}
