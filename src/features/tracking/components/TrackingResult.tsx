import { selectFeature } from '@app/store/actions.js';
import {
  inspectingSelector,
  trackingActiveTrackIdSelector,
} from '@app/store/selectors.js';
import type { RootState } from '@app/store/store.js';
import { RANGE_LAYER } from '@features/elevationChart/rangeLayer.js';
import { ColorizedNoDataLayer } from '@features/map/maplibre/overlays/ColorizedNoDataLayer.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { useLayerOrder } from '@features/map/maplibre/overlays/layerOrder.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  type PointProps,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { bandSlot } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import { circlePolygon } from '@shared/circlePolygon.js';
import { availableColorizer } from '@shared/colorizers/colorize.js';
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
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { Fragment, type ReactElement, useMemo, useState } from 'react';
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

const LINES_SLOT = bandSlot('tracking', 'lines');

/** A track's layers, bottom first, its line's or its colorized runs' last. */
const trackLayers = (token: string) => {
  const id = deviceId(token);

  const layer = (part: string) => `${SOURCE}/${part}/${id}`;

  return {
    halo: layer('halo'),
    dots: layer('dots'),
    line: layer('line'),
    noData: `${COLORIZE}/no-data/${id}`,
    run: (index: number) => `${COLORIZE}/run/${id}/${index}`,
  };
};

type TrackProps = PointProps & {
  /** A point of a track but its last, which is the device's pin. */
  kind?: 'dot';
  /** The device's token, of its line and dots. */
  token?: string;
  color?: string;
  width?: number;
};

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

  const selected = useAppSelector(trackingActiveTrackIdSelector);

  const followed = useAppSelector((state) => state.map.followedDevice);

  const featuresOpacity = useFeatureOpacity('tracking');

  const interactive = useAppSelector(inspectingSelector);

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

  // As `useZoomColorize`: the nearest whole zoom, and one for all where the
  // mode doesn't smooth by it.
  const colorizeZoom = !picked || picked.spanBased ? 0 : Math.round(zoom);

  // Segmented and colorized once per tracks, mode and zoom: the
  // windowed smoothing is too costly to repeat on every hover.
  const perTrack = useMemo(
    () =>
      resolved.map((track) => {
        const segments = splitTrackSegments(track);

        // Where the persisted mode has nothing to say about this device, its
        // own line stands.
        const colorizer =
          !picked || (picked.needsElevation && !hasElevation(track.trackPoints))
            ? null
            : availableColorizer(picked, [
                trackPointsToFeature(track.trackPoints),
              ]);

        const colorized = colorizer
          ? colorizedRuns(
              segments.flatMap((segment) =>
                colorizer.compute([trackPointsToFeature(segment)], {
                  zoom: colorizeZoom,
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
    [resolved, picked, colorizeZoom, steepnessScale],
  );

  const data = useMemo((): PointCollection => {
    const features: Feature<Geometry, TrackProps>[] = [];

    for (const { track, segments } of perTrack) {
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
              token: track.token,
              color,
              width,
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
              kind: 'dot',
              token: track.token,
              color,
              width,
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
      features: points.map((tp) => ({
        type: 'Feature',
        properties: {},
        geometry: circlePolygon(tp, tp.accuracy!),
      })),
    };
  }, [resolved, hovered]);

  const restyleKey = JSON.stringify([selected, featuresOpacity]);

  useTerrainRestyle(SOURCE, restyleKey);

  useTerrainRestyle(ACCURACY, restyleKey);

  const charted = useAppSelector(({ elevationChart: { target } }) =>
    target?.type === 'tracking' ? target.token : null,
  );

  useLayerOrder(
    perTrack.flatMap(({ track, colorized }) => {
      const { halo, dots, line, noData, run } = trackLayers(track.token);

      return [
        halo,
        ...(track.token === charted ? [RANGE_LAYER] : []),
        dots,
        line,
        noData,
        ...(colorized?.runs ?? []).map(({ index }) => run(index)),
      ];
    }),
    LINES_SLOT,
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
          beforeId={bandSlot('tracking', 'areas')}
          paint={{
            'fill-color': '#3388ff',
            'fill-opacity': 0.2 * featuresOpacity,
          }}
        />

        <Layer
          id={`${ACCURACY}/line`}
          type="line"
          beforeId={bandSlot('tracking', 'areas')}
          paint={{
            'line-color': '#3388ff',
            'line-width': 2,
            'line-opacity': featuresOpacity,
          }}
        />
      </Source>

      <PointsOverlay
        id={SOURCE}
        band="tracking"
        data={data}
        interactive={interactive}
        onClick={handleClick}
        onHover={setHovered}
        hitLayers={[
          layer('hit'),
          ...(showPoints
            ? perTrack.map(({ track }) => trackLayers(track.token).dots)
            : []),
        ]}
      >
        {/* Wider than the line, so a finger needn't land on it exactly; under
            the dots, which are hovered on their own. */}
        <Layer
          id={layer('hit')}
          source={SOURCE}
          type="line"
          beforeId={bandSlot('tracking', 'areas')}
          filter={isLine}
          paint={{
            'line-color': '#000',
            'line-opacity': 0,
            'line-width': ['+', ['get', 'width'], 8],
          }}
        />

        {perTrack.map(({ track, colorized }) => {
          const layers = trackLayers(track.token);

          const ofTrack: ExpressionSpecification = [
            '==',
            ['get', 'token'],
            track.token,
          ];

          const isSelected = track.token === selected;

          return (
            <Fragment key={track.token}>
              {/* The selection's halo, or a colorized track's casing. */}
              <Layer
                id={layers.halo}
                source={SOURCE}
                type="line"
                beforeId={LINES_SLOT}
                filter={[
                  'all',
                  isLine,
                  ofTrack,
                  isSelected || colorized !== null,
                ]}
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{
                  'line-color': isSelected ? SELECTION_COLOR : HALO_COLOR,
                  'line-width': ['+', ['get', 'width'], HALO_WIDTH],
                  'line-opacity':
                    (isSelected ? HALO_OPACITY : 1) * featuresOpacity,
                }}
              />

              {/* Under the line, so a colorized one stays readable. Only when
                  shown: over 3D terrain each circle layer costs textures. */}
              {showPoints && (
                <Layer
                  id={layers.dots}
                  source={SOURCE}
                  type="circle"
                  beforeId={LINES_SLOT}
                  filter={['all', isDot, ofTrack]}
                  paint={{
                    'circle-color': ['get', 'color'],
                    'circle-radius': ['get', 'width'],
                    'circle-opacity': featuresOpacity,
                  }}
                />
              )}

              <Layer
                id={layers.line}
                source={SOURCE}
                type="line"
                beforeId={LINES_SLOT}
                filter={['all', isLine, ofTrack, colorized === null]}
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{
                  'line-color': ['get', 'color'],
                  'line-width': ['get', 'width'],
                  'line-opacity': featuresOpacity,
                }}
              />
            </Fragment>
          );
        })}
      </PointsOverlay>

      {showLine &&
        perTrack.map(({ track, colorized }) => {
          const layers = trackLayers(track.token);

          const width = track.width || DEFAULT_TRACK_WIDTH;

          return (
            colorized && (
              <Fragment key={track.token}>
                {colorized.noData.features.length > 0 && (
                  <ColorizedNoDataLayer
                    id={layers.noData}
                    slot={LINES_SLOT}
                    data={colorized.noData}
                    width={Math.max(1, width - 2)}
                    opacity={featuresOpacity}
                  />
                )}

                {colorized.runs.map((run) => (
                  <ColorizedRunLayer
                    key={run.index}
                    id={layers.run(run.index)}
                    slot={LINES_SLOT}
                    run={run}
                    width={width}
                    opacity={featuresOpacity}
                  />
                ))}
              </Fragment>
            )
          );
        })}

      {tooltipFor(selectedId)}

      {hovered !== selectedId && tooltipFor(hovered)}
    </>
  );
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
