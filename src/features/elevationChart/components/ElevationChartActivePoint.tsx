import {
  activeMapToolSelector,
  inPickingModeSelector,
} from '@app/store/selectors.js';
import { VertexValues } from '@features/dataViewer/components/VertexValues.js';
import { useTrackReading } from '@features/dataViewer/hooks/useTrackReading.js';
import { colorizedBeside } from '@features/dataViewer/trackReading.js';
import { useVertexTooltipShown } from '@features/dataViewer/vertexTooltip.js';
import { useCssColor } from '@features/map/maplibre/overlays/cssColor.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { featuresAt } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useRouteTimeAt } from '@features/routePlanner/hooks/useRouteTimeAt.js';
import { ROUTE_POINTS_LAYER } from '@features/routePlanner/mapSources.js';
import { markerShape } from '@shared/components/MarkerIcon.js';
import { HALO_WIDTH } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Marker, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection, LineString } from 'geojson';
import type { MapMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useColorizedValue } from '../hooks/useColorizedValue.js';
import { elevationChartSetActivePoint } from '../model/actions.js';
import type { ElevationProfilePoint } from '../model/reducer.js';
import {
  elevatedRuns,
  profileSlice,
  projectOnProfile,
} from '../profilePoint.js';
import { RANGE_LAYER } from '../rangeLayer.js';
import { targetLineWidth } from '../targetLineWidth.js';
import styles from './ElevationChartActivePoint.module.css';
import { ProfileReadout } from './ProfileReadout.js';

// How near the line the pointer must come, and the shortest move along it
// worth a readout.
const HOVER_TOLERANCE_PX = 14;

const MIN_STEP_M = 0.1;

// Clear of the ghost of a point that a drag of the route would add.
const PIN_ABOVE = -markerShape('pin').labelAnchor[1];

const HANDLE_ABOVE = -markerShape('handle').labelAnchor[1];

/**
 * Points the chart at the place under the pointer, projected onto the
 * profile's own line; on the map's pointer events, as a hit layer would take
 * the lines' own clicks. Returns the place last pointed at so.
 */
function useProfileHover(): ElevationProfilePoint | null {
  const [mapPoint, setMapPoint] = useState<ElevationProfilePoint | null>(null);

  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const points = useAppSelector(
    (state) => state.elevationChart.elevationProfilePoints,
  );

  const activeDistance = useAppSelector(
    (state) => state.elevationChart.activePoint?.distance,
  );

  // Read at the event, so a new readout doesn't rebind the listeners.
  const activeRef = useRef(activeDistance);

  useEffect(() => {
    activeRef.current = activeDistance;
  });

  // While a picking mode owns the map the features go inert, this readout too.
  const picking = useAppSelector(inPickingModeSelector);

  useEffect(() => {
    if (!map || picking || !points?.length) {
      return;
    }

    const clear = () => {
      if (activeRef.current !== undefined) {
        dispatch(elevationChartSetActivePoint(null));
      }
    };

    const onMove = ({
      lngLat,
      point: pointer,
      originalEvent,
    }: MapMouseEvent) => {
      const point = projectOnProfile(points, lngLat.lat, lngLat.lng);

      if (
        !point ||
        map.project([point.lon, point.lat]).dist(pointer) >
          HOVER_TOLERANCE_PX ||
        // A route's point, and a tooltip on the map, show figures of their own.
        originalEvent.target !== map.getCanvas() ||
        featuresAt(map, pointer, [ROUTE_POINTS_LAYER]).some(
          ({ properties }) => properties['told'],
        )
      ) {
        clear();

        return;
      }

      const active = activeRef.current;

      if (
        active === undefined ||
        Math.abs(active - point.distance) >= MIN_STEP_M
      ) {
        setMapPoint(point);

        dispatch(elevationChartSetActivePoint(point));
      }
    };

    const container = map.getContainer();

    map.on('mousemove', onMove);

    container.addEventListener('mouseleave', clear);

    return () => {
      map.off('mousemove', onMove);

      container.removeEventListener('mouseleave', clear);
    };
  }, [map, picking, points, dispatch]);

  return mapPoint;
}

export function ElevationChartActivePoint({
  opacity,
}: {
  /** The charted line's. */
  opacity: number;
}): ReactElement {
  const mapPoint = useProfileHover();

  const language = useAppSelector((state) => state.l10n.language);

  const target = useAppSelector((state) => state.elevationChart.target);

  const activePoint = useAppSelector(
    (state) => state.elevationChart.activePoint,
  );

  // The pointer itself then marks the place.
  const onMap = activePoint !== null && activePoint === mapPoint;

  // It has the profile's figures too.
  const atVertex = useVertexTooltipShown() && onMap;

  const pinGhost = useAppSelector(
    (state) =>
      state.elevationChart.target?.type === 'route-planner' &&
      state.routePlanner.mode !== 'route' &&
      activeMapToolSelector(state) === 'route-planner',
  );

  const range = useAppSelector((state) => state.elevationChart.range);

  const points = useAppSelector(
    (state) => state.elevationChart.elevationProfilePoints,
  );

  const colorized = useColorizedValue(
    activePoint?.distance,
    points?.at(-1)?.distance ?? 0,
    target,
  );

  const timeAt = useRouteTimeAt(target?.type === 'route-planner');

  const recorded = useTrackReading(
    target?.type === 'track-viewer',
    activePoint,
  );

  const rangeWidth = useAppSelector(targetLineWidth) + HALO_WIDTH;

  const danger = useCssColor('--bs-danger', '#dc3545');

  useTerrainRestyle(RANGE_LAYER, JSON.stringify([rangeWidth, danger, opacity]));

  // Broken at the profile's own gaps, which the track never travelled.
  const band = useMemo((): FeatureCollection<LineString> | null => {
    if (!range || !points?.length) {
      return null;
    }

    const runs = elevatedRuns(profileSlice(points, range.from, range.to))
      .filter((run) => run.length > 1)
      .map((run) => ({
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'LineString' as const,
          coordinates: run.map(({ lat, lon }) => [lon, lat]),
        },
      }));

    return runs.length ? { type: 'FeatureCollection', features: runs } : null;
  }, [range, points]);

  return (
    <>
      {/* Over the halo the line wears, under the line, which keeps a
          colorized line's own colors: put there by the line's component
          (`useLayerOrder`). */}
      {band && (
        <Source id={RANGE_LAYER} type="geojson" data={band}>
          <Layer
            id={RANGE_LAYER}
            type="line"
            beforeId={SLOTS.lines}
            // Butt ends, so the band stops where the marked stretch does.
            layout={{ 'line-cap': 'butt', 'line-join': 'round' }}
            paint={{
              'line-color': danger,
              'line-width': rangeWidth,
              'line-opacity': opacity,
            }}
          />
        </Source>
      )}

      {/* An HTML marker, not a symbol: a symbol whose data changes on every
          pointer move fades out until the pointer rests. */}
      {activePoint && !onMap && (
        <Marker
          longitude={activePoint.lon}
          latitude={activePoint.lat}
          style={{ pointerEvents: 'none' }}
        >
          <div className={styles['dot']} />
        </Marker>
      )}

      {activePoint && !atVertex && (
        <MapTooltip
          lat={activePoint.lat}
          lon={activePoint.lon}
          above={onMap && pinGhost ? PIN_ABOVE : HANDLE_ABOVE}
        >
          <ProfileReadout
            point={activePoint}
            points={points ?? []}
            colorized={colorizedBeside(
              colorized,
              recorded.fields,
              recorded.time !== undefined,
            )}
            time={timeAt(activePoint.distance) ?? recorded.time}
          />

          <VertexValues
            fields={recorded.fields}
            language={language}
            bearing={0}
          />
        </MapTooltip>
      )}
    </>
  );
}
