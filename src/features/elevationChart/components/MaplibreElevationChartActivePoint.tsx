import { inPickingModeSelector } from '@app/store/selectors.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { useCssColor } from '@features/map/maplibre/overlays/cssColor.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { MarkerIcon, markerShape } from '@shared/components/MarkerIcon.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { HALO_WIDTH } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { Layer, Marker, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection, LineString } from 'geojson';
import type { MapMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useRef } from 'react';
import { FaInfo, FaPalette } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { gradeAt } from '../grade.js';
import { useColorizedValue } from '../hooks/useColorizedValue.js';
import { elevationChartSetActivePoint } from '../model/actions.js';
import { gradeWindowMeters } from '../model/settingsReducer.js';
import {
  elevatedRuns,
  profileSlice,
  projectOnProfile,
} from '../profilePoint.js';
import { targetLineWidth } from '../targetLineWidth.js';
import styles from './MaplibreElevationChartActivePoint.module.css';

// As `ElevationChartActivePoint`: how near the line the pointer must come, and
// the shortest move along it worth a readout.
const HOVER_TOLERANCE_PX = 14;

const MIN_STEP_M = 0.1;

const RANGE_SOURCE = 'fm-elevation-range';

const PIN = markerShape(undefined);

const INFO_ICON = <FaInfo color="grey" />;

/**
 * Points the chart at the place under the pointer, projected onto the
 * profile's own line; on the map's pointer events, as a hit layer would take
 * the lines' own clicks.
 */
function useProfileHover() {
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

    const onMove = ({ lngLat, point: pointer }: MapMouseEvent) => {
      const point = projectOnProfile(points, lngLat.lat, lngLat.lng);

      if (
        !point ||
        map.project([point.lon, point.lat]).dist(pointer) > HOVER_TOLERANCE_PX
      ) {
        clear();

        return;
      }

      const active = activeRef.current;

      if (
        active === undefined ||
        Math.abs(active - point.distance) >= MIN_STEP_M
      ) {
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
}

/** `ElevationChartActivePoint` on the MapLibre map. */
export function MaplibreElevationChartActivePoint(): ReactElement {
  useProfileHover();

  const m = useMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const activePoint = useAppSelector(
    (state) => state.elevationChart.activePoint,
  );

  const range = useAppSelector((state) => state.elevationChart.range);

  const points = useAppSelector(
    (state) => state.elevationChart.elevationProfilePoints,
  );

  const grade = useAppSelector(({ elevationChart, elevationSettings }) => {
    const { activePoint, elevationProfilePoints } = elevationChart;

    return activePoint && elevationProfilePoints
      ? gradeAt(
          elevationProfilePoints,
          activePoint,
          gradeWindowMeters(elevationSettings.gradeWindow),
        )
      : undefined;
  });

  const colorized = useColorizedValue(activePoint?.distance);

  const rangeWidth = useAppSelector(targetLineWidth) + HALO_WIDTH;

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const danger = useCssColor('--bs-danger', '#dc3545');

  useTerrainRestyle(RANGE_SOURCE, JSON.stringify([rangeWidth, danger]));

  const nf0 = useNumberFormat({
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  // Signed, so the readout says which way the slope goes.
  const nfSigned1 = useNumberFormat({
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });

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
          colorized line's own colors. */}
      {band && (
        <Source id={RANGE_SOURCE} type="geojson" data={band}>
          <Layer
            id={RANGE_SOURCE}
            type="line"
            beforeId={SLOTS.halo}
            // Butt ends, so the band stops where the marked stretch does.
            layout={{ 'line-cap': 'butt', 'line-join': 'round' }}
            paint={{
              'line-color': danger,
              'line-width': rangeWidth,
              'line-opacity': featuresOpacity,
            }}
          />
        </Source>
      )}

      {/* An HTML marker, not a symbol: a symbol whose data changes on every
          pointer move fades out until the pointer rests. */}
      {activePoint && (
        <Marker
          longitude={activePoint.lon}
          latitude={activePoint.lat}
          anchor="top-left"
          offset={[-PIN.anchor[0], -PIN.anchor[1]]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={styles['icon']}
            style={{ width: PIN.size[0], height: PIN.size[1] }}
          >
            <MarkerIcon faIcon={INFO_ICON} color="grey" />
          </div>

          <div
            className={styles['readout']}
            // Where Leaflet puts a `right` tooltip: the label anchor offset by
            // (10, 10), plus its 6 px margin; the arrow overlaps the pin's head.
            style={{
              left: PIN.anchor[0] + PIN.labelAnchor[0] + 16,
              top: PIN.anchor[1] + PIN.labelAnchor[1] + 10,
            }}
          >
            → {formatDistance(activePoint.distance, language)}
            {' ▴ '}
            {nf0.format(activePoint.ele)} {m?.general.masl}
            {typeof activePoint.climbUp === 'number' &&
              typeof activePoint.climbDown === 'number' && (
                <>
                  <br />
                  {' ↑ '}
                  {nf0.format(activePoint.climbUp)} m{' ↓ '}
                  {nf0.format(activePoint.climbDown)} m
                </>
              )}
            {grade !== undefined && (
              <>
                <br />
                {' ∡ '}
                {nfSigned1.format(grade * 100)} % (
                {nfSigned1.format((Math.atan(grade) * 180) / Math.PI)}°)
              </>
            )}
            {colorized !== undefined && (
              <>
                <br /> <FaPalette /> {colorized}
              </>
            )}
          </div>
        </Marker>
      )}
    </>
  );
}
