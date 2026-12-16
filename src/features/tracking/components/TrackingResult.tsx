import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import type { RootState } from '@app/store/store.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import {
  availableColorizer,
  NO_DATA_COLOR,
  NO_DATA_OPACITY,
} from '@shared/colorizers/colorize.js';
import { colorizedRuns } from '@shared/colorizers/colorizedRuns.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useUnlockedColorizingMode } from '@shared/colorizers/premiumColorize.js';
import { markerShape } from '@shared/components/MarkerIcon.js';
import {
  HALO_COLOR,
  HALO_OPACITY,
  HALO_WIDTH,
  SELECTION_COLOR,
} from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { type ReactElement, useMemo, useState } from 'react';
import { FaCrosshairs, FaUser } from 'react-icons/fa';
import { useDispatch, useStore } from 'react-redux';
import { hasElevation } from '../chartTrack.js';
import { trackingActions } from '../model/actions.js';
import type { Track, TrackPoint } from '../model/types.js';
import { trackPointsToFeature } from '../trackGeojson.js';
import {
  DEFAULT_TRACK_COLOR,
  DEFAULT_TRACK_WIDTH,
  resolveTracks,
  splitTrackSegments,
} from '../tracks.js';
import { tooltipText } from './trackPointTooltip.js';

const SOURCE = 'fm-tracking';

const COLORIZE = 'fm-tracking-colorize';

const ACCURACY = 'fm-tracking-accuracy';

const PIN_ABOVE = -markerShape('pin').labelAnchor[1];

const isLine: ExpressionSpecification = ['==', ['geometry-type'], 'LineString'];

const isDot: ExpressionSpecification = ['==', ['get', 'kind'], 'dot'];

/** The tracked devices' tracks. */
export function TrackingResult(): ReactElement | null {
  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const showLine = useAppSelector((state) => state.trackingSettings.showLine);

  const showPoints = useAppSelector(
    (state) => state.trackingSettings.showPoints,
  );

  const trackedDevices = useAppSelector(
    (state) => state.tracking.trackedDevices,
  );

  const tracks = useAppSelector((state) => state.tracking.tracks);

  const colorizeBy = useUnlockedColorizingMode(
    useAppSelector((state) => state.trackingSettings.colorizeBy),
  );

  const zoom = useAppSelector((state) => state.map.zoom);

  const steepnessScale = useAppSelector(
    (state) => state.elevationSettings.steepnessScale,
  );

  const selected = useAppSelector((state) =>
    state.main.selection?.type === 'tracking'
      ? state.main.selection.id
      : undefined,
  );

  const followed = useAppSelector((state) => state.map.followedDevice);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const interactive =
    useAppSelector(selectingModeSelector) || Boolean(window.fmEmbedded);

  const df = useDateTimeFormat({
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const nf = useNumberFormat({
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const resolved = useMemo(
    () => resolveTracks(tracks, trackedDevices),
    [tracks, trackedDevices],
  );

  const picked = colorizeBy ? colorizers[colorizeBy] : null;

  // Segmented and colorized once per tracks, mode and zoom: the
  // windowed smoothing is too costly to repeat on every hover.
  const perTrack = useMemo(
    () =>
      resolved.map((track) => {
        const segments = splitTrackSegments(track);

        // Where the persisted mode has nothing to say about this device, its
        // own line stands.
        const colorizer =
          picked?.needsElevation && !hasElevation(track.trackPoints)
            ? null
            : availableColorizer(picked, [
                trackPointsToFeature(track.trackPoints),
              ]);

        const colorized = colorizer
          ? colorizedRuns(
              segments.flatMap((segment) =>
                colorizer.compute([trackPointsToFeature(segment)], {
                  zoom,
                  steepnessScale,
                }),
              ),
              colorizer.palette,
            )
          : null;

        return {
          track,
          segments,
          colorized: colorized?.runs.length ? colorized : null,
        };
      }),
    [resolved, picked, zoom, steepnessScale],
  );

  const data = useMemo((): PointCollection => {
    const features: PointCollection['features'] = [];

    for (const { track, segments, colorized } of perTrack) {
      const color = track.color || DEFAULT_TRACK_COLOR;

      const width = track.width || DEFAULT_TRACK_WIDTH;

      const isSelected = track.token === selected;

      if (showLine && track.trackPoints.length > 1) {
        for (const segment of segments) {
          if (segment.length < 2) {
            continue;
          }

          features.push({
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: segment.map(({ lon, lat }) => [lon, lat]),
            },
            properties: {
              // Hovered as a line, no point's: the tooltip stays where it is.
              id: `${deviceId(track.token)}#line`,
              shape: 'none',
              ...({
                color,
                width,
                selected: isSelected,
                colorized: Boolean(colorized),
              } as object),
            },
          });
        }
      }

      const last = track.trackPoints.at(-1);

      if (showPoints) {
        for (const tp of track.trackPoints.slice(0, -1)) {
          features.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [tp.lon, tp.lat] },
            properties: {
              id: `${deviceId(track.token)}/${tp.id}`,
              shape: 'none',
              ...({ kind: 'dot', color, width } as object),
            },
          });
        }
      }

      const icon =
        last &&
        markerImageId({
          faIcon:
            track.token === followed ? (
              <FaCrosshairs color={color} />
            ) : (
              <FaUser color={color} />
            ),
          color,
          halo: isSelected ? SELECTION_COLOR : undefined,
        });

      if (last && icon) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [last.lon, last.lat] },
          properties: {
            id: deviceId(track.token),
            icon,
            shape: 'pin',
            selected: isSelected,
          },
        });
      }
    }

    return { type: 'FeatureCollection', features };
  }, [perTrack, showLine, showPoints, selected, followed]);

  // What the pointer is on: a device's marker or line, or one of its points.
  const [hovered, setHovered] = useState<string | null>(null);

  const handleClick = (id: string, event: MouseEvent) => {
    const token = decodeURIComponent(id.split(/[/#]/)[0] ?? '');

    if (!event.shiftKey) {
      dispatch(selectFeature({ type: 'tracking', id: token }));
    } else if (store.getState().map.followedDevice === token) {
      dispatch(trackingActions.follow(null));
    } else {
      trackMatomo(['trackEvent', 'Tracking', 'follow']);

      dispatch(trackingActions.follow(token));
    }
  };

  // Each device's last fix, and the point hovered, ringed by its accuracy.
  const accuracy = useMemo((): FeatureCollection<Polygon> => {
    const hoveredPoint = pointOf(resolved, hovered).point;

    const points = [
      ...resolved.map((track) => track.trackPoints.at(-1)),
      hoveredPoint,
    ].filter(
      (tp, i, all): tp is TrackPoint =>
        typeof tp?.accuracy === 'number' && all.indexOf(tp) === i,
    );

    return {
      type: 'FeatureCollection',
      features: points.map((tp) => circleAround(tp, tp.accuracy!)),
    };
  }, [resolved, hovered]);

  const restyleKey = JSON.stringify([selected, featuresOpacity]);

  useTerrainRestyle(SOURCE, restyleKey);

  useTerrainRestyle(ACCURACY, restyleKey);

  useTerrainRestyle(`${COLORIZE}/no-data`, restyleKey);

  const noData = useMemo(
    (): FeatureCollection<LineString> => ({
      type: 'FeatureCollection',
      features: perTrack.flatMap(({ track, colorized }) =>
        (colorized?.noData.features ?? []).map(
          (feature): Feature<LineString> => ({
            ...feature,
            properties: { width: track.width || DEFAULT_TRACK_WIDTH },
          }),
        ),
      ),
    }),
    [perTrack],
  );

  if (resolved.length === 0) {
    return null;
  }

  const selectedId = selected == null ? null : deviceId(selected);

  // The selected device's tooltip stays shown, and the hovered point's beside
  // it.
  const tooltipFor = (id: string | null | undefined) => {
    const { track, point, isLast } = pointOf(resolved, id);

    if (!track || !point) {
      return null;
    }

    // A point's dot is its width across; the last one is the device's pin.
    const above = isLast
      ? PIN_ABOVE
      : 1.5 * (track.width || DEFAULT_TRACK_WIDTH);

    return (
      <MapTooltip key={id} lat={point.lat} lon={point.lon} above={above}>
        {tooltipText(df, nf, point, isLast ? track.label : undefined)}
      </MapTooltip>
    );
  };

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  return (
    <>
      <Source id={ACCURACY} type="geojson" data={accuracy}>
        <Layer
          id={`${ACCURACY}/fill`}
          type="fill"
          beforeId={SLOTS.lines}
          paint={{
            'fill-color': '#3388ff',
            'fill-opacity': 0.2 * featuresOpacity,
          }}
        />

        <Layer
          id={`${ACCURACY}/line`}
          type="line"
          beforeId={SLOTS.lines}
          paint={{
            'line-color': '#3388ff',
            'line-width': 2,
            'line-opacity': featuresOpacity,
          }}
        />
      </Source>

      <PointsOverlay
        id={SOURCE}
        data={data}
        interactive={interactive}
        onClick={handleClick}
        onHover={setHovered}
        hitLayers={[layer('hit'), layer('dots')]}
      >
        {/* The selection's halo, or a colorized track's casing. */}
        <Layer
          id={layer('halo')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.halo}
          filter={[
            'all',
            isLine,
            ['any', ['get', 'selected'], ['get', 'colorized']],
          ]}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': [
              'case',
              ['get', 'selected'],
              SELECTION_COLOR,
              HALO_COLOR,
            ],
            'line-width': ['+', ['get', 'width'], HALO_WIDTH],
            'line-opacity': [
              'case',
              ['get', 'selected'],
              HALO_OPACITY * featuresOpacity,
              featuresOpacity,
            ],
          }}
        />

        <Layer
          id={layer('lines')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={['all', isLine, ['!', ['get', 'colorized']]]}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': featuresOpacity,
          }}
        />

        {/* Wider than the line, so a finger needn't land on it exactly. */}
        <Layer
          id={layer('hit')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={isLine}
          paint={{
            'line-color': '#000',
            'line-opacity': 0,
            'line-width': ['+', ['get', 'width'], 8],
          }}
        />

        <Layer
          id={layer('dots')}
          source={SOURCE}
          type="circle"
          beforeId={SLOTS.lines}
          filter={isDot}
          paint={{
            'circle-color': ['get', 'color'],
            'circle-radius': ['get', 'width'],
            'circle-opacity': featuresOpacity,
          }}
        />
      </PointsOverlay>

      {showLine && noData.features.length > 0 && (
        <Source id={`${COLORIZE}/no-data`} type="geojson" data={noData}>
          <Layer
            id={`${COLORIZE}/no-data`}
            type="line"
            beforeId={SLOTS.lines}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': NO_DATA_COLOR,
              'line-width': ['max', 1, ['-', ['get', 'width'], 2]],
              'line-opacity': NO_DATA_OPACITY * featuresOpacity,
            }}
          />
        </Source>
      )}

      {showLine &&
        perTrack.flatMap(({ track, colorized }) =>
          (colorized?.runs ?? []).map((run) => (
            <ColorizedRunLayer
              key={`${track.token}/${run.index}`}
              id={`${COLORIZE}/${track.token}/${run.index}`}
              run={run}
              width={track.width || DEFAULT_TRACK_WIDTH}
              opacity={featuresOpacity}
            />
          )),
        )}

      {tooltipFor(selectedId)}

      {hovered !== selectedId && tooltipFor(hovered)}
    </>
  );
}

/** A circle of `meters` around a point, the ground taken as flat. */
function circleAround(
  { lat, lon }: TrackPoint,
  meters: number,
): Feature<Polygon> {
  const dLat = meters / 111_320;

  const dLon = dLat / Math.cos((lat * Math.PI) / 180);

  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;

    return [lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)];
  });

  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

/** A device's feature id: its token, free text, without `/` and `#`. */
const deviceId = (token: string) => encodeURIComponent(token);

/**
 * A device's last fix, or (`<device id>/<point id>`) one of its points; nothing
 * for its line (`<device id>#line`).
 */
function pointOf(tracks: Track[], id: string | null | undefined) {
  const [device, pointId] = id?.includes('#') ? [] : (id?.split('/') ?? []);

  const track = tracks.find((t) => deviceId(t.token) === device);

  return {
    track,
    point:
      pointId === undefined
        ? track?.trackPoints.at(-1)
        : track?.trackPoints.find((tp) => String(tp.id) === pointId),
    isLast: pointId === undefined,
  };
}
