import { selectFeature } from '@app/store/actions.js';
import {
  activeMapToolSelector,
  selectingModeSelector,
} from '@app/store/selectors.js';
import { DATA_VIEWER_SOURCE } from '@features/dataViewer/model/dataViewerFeatures.js';
import { Text } from '@features/l10n/Text.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import {
  type DragAt,
  nearestOnLine,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import { hitsInteractiveOverlay } from '@features/map/maplibre/overlays/overlayInteraction.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import {
  colorizeGeometrySource,
  NO_DATA_COLOR,
  NO_DATA_OPACITY,
} from '@shared/colorizers/colorize.js';
import { colorizedRuns } from '@shared/colorizers/colorizedRuns.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useZoomColorize } from '@shared/colorizers/useZoomColorize.js';
import { markerShape } from '@shared/components/MarkerIcon.js';
import {
  HALO_COLOR,
  HALO_OPACITY,
  HALO_WIDTH,
  SELECTION_COLOR,
} from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection } from 'geojson';
import type {
  ExpressionSpecification,
  MapLayerMouseEvent,
  MapMouseEvent,
} from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { FaCloudSun, FaPlay, FaStop } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useRouteColorizeMode } from '../hooks/useRouteColorizeMode.js';
import { useOpenRoutePanel } from '../hooks/useRoutePanel.js';
import { useRouteSchedule } from '../hooks/useRouteSchedule.js';
import { useTurnBacks } from '../hooks/useTurnBacks.js';
import { useHoverSpot } from '../hoverSpot.js';
import {
  routePlannerAddPoint,
  routePlannerSetActiveAlternativeIndex,
  routePlannerSetFinish,
  routePlannerSetPoint,
  routePlannerSetStart,
} from '../model/actions.js';
import { ISOCHRONE_FILL_OPACITY, isochroneColor } from '../model/isochrones.js';
import { routeMilestones } from '../model/milestones.js';
import { routeColorizeFeatures } from '../model/pathDetails.js';
import { directLegsSelector } from '../model/reducer.js';
import { stopNumber } from '../model/routeColors.js';
import { pointFigures, summaryFigures } from '../model/routeFigures.js';
import { routeLines } from '../model/routeMapFeatures.js';
import { isShaping, stretchBounds } from '../model/shaping.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { maneuverIcon } from './maneuverIcon.js';
import { RouteLabel, RouteSummary } from './RouteSummary.js';

const LINES = 'fm-route';

const POINTS = 'fm-route-points';

const COLORIZE = 'fm-route-colorize';

const ISOCHRONES = 'fm-route-isochrones';

const MILESTONES = 'fm-route-milestones';

const START_COLOR = '#409a40';

const FINISH_COLOR = '#d9534f';

const WAYPOINT_COLOR = '#3e64d5';

// The glyph of a shaping point the route turns back at, as Leaflet's.
const TURN_BACK_COLOR = '#f0ad4e';

const START_ICON = <FaPlay color={START_COLOR} />;

const FINISH_ICON = <FaStop color={FINISH_COLOR} />;

// How far above its point a tooltip's arrow sits: a pin's head, a handle's.
const PIN_ABOVE = -markerShape('pin').labelAnchor[1];

const HANDLE_ABOVE = -markerShape('handle').labelAnchor[1];

const isSelected: ExpressionSpecification = ['get', 'selected'];

const ignoreClick = () => {};

const hoverQuery = window.matchMedia('(hover: hover)');

const POINT_LAYERS = [`${POINTS}/markers`, `${POINTS}/selected-markers`];

/** Where the row hovered in the route panel is, as `RouteHoverMarker`. */
function HoverSpot(): ReactElement | null {
  const hovered = useHoverSpot();

  const data = useMemo((): PointCollection | null => {
    const icon =
      hovered &&
      markerImageId({
        faIcon:
          hovered.kind === 'maneuver' ? (
            maneuverIcon(hovered.maneuver, hovered.left)
          ) : (
            <FaCloudSun />
          ),
        color: 'grey',
      });

    return hovered && icon
      ? {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [hovered.lon, hovered.lat],
              },
              properties: { id: 'spot', icon, shape: 'pin', selected: true },
            },
          ],
        }
      : null;
  }, [hovered]);

  return (
    data && (
      <PointsOverlay
        id="fm-route-hover"
        data={data}
        interactive={false}
        onClick={ignoreClick}
      />
    )
  );
}

/** `RoutePlannerResult` on the MapLibre map: the route as drawn and its points. */
export function MaplibreRoutePlannerResult(): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const map = useMap().current?.getMap();

  const points = useAppSelector((state) => state.routePlanner.points);

  const finishOnly = useAppSelector((state) => state.routePlanner.finishOnly);

  const alternatives = useAppSelector(
    (state) => state.routePlanner.alternatives,
  );

  const waypoints = useAppSelector((state) => state.routePlanner.waypoints);

  const activeAlternativeIndex = useAppSelector(
    (state) => state.routePlanner.activeAlternativeIndex,
  );

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const mode = useAppSelector((state) => state.routePlanner.mode);

  const pickMode = useAppSelector((state) => state.routePlanner.pickMode);

  const { lineWidth, lineOpacity, markerOpacity } = useAppSelector(
    (state) => state.routePlannerSettings,
  );

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const tool = useAppSelector(activeMapToolSelector);

  const selectedPoint = useAppSelector((state) =>
    state.main.selection?.type === 'route-point'
      ? state.main.selection.id
      : undefined,
  );

  const selectedSegment = useAppSelector((state) =>
    state.main.selection?.type === 'route-leg'
      ? state.main.selection.id
      : undefined,
  );

  const selecting = useAppSelector(selectingModeSelector);

  const directLegs = useAppSelector(directLegsSelector);

  const schedule = useRouteSchedule();

  const turnBacks = useTurnBacks();

  const openRoutePanel = useOpenRoutePanel();

  const routePlannerToolActive =
    tool === 'route-planner' ||
    selectedPoint !== undefined ||
    selectedSegment !== undefined;

  const interactive = selecting || routePlannerToolActive;

  const onlyStart =
    transportTypeDefs[transportType]?.api === 'gh' && mode !== 'route';

  const alternative = alternatives[activeAlternativeIndex];

  const zoom = useAppSelector((state) => state.map.zoom);

  const colorizeBy = useRouteColorizeMode();

  const renderGeojson = useAppSelector(
    (state) => state.routePlanner.renderGeojson,
  );

  const isochrones = useAppSelector((state) => state.routePlanner.isochrones);

  const milestonesMode = useAppSelector(
    (state) => state.routePlanner.milestones,
  );

  const activeColorizer = colorizeBy ? colorizers[colorizeBy] : null;

  // Only the active alternative, from the densified line once an elevation
  // mode has it; the casing shows as its edges.
  const colorizeFeatures = useMemo(
    () =>
      activeColorizer
        ? routeColorizeFeatures(
            alternative,
            colorizeGeometrySource(activeColorizer, renderGeojson),
          )
        : [],
    [activeColorizer, renderGeojson, alternative],
  );

  const colorizedPositions = useZoomColorize(
    activeColorizer,
    colorizeFeatures,
    zoom,
  );

  const colorized = useMemo(
    () =>
      activeColorizer
        ? colorizedRuns(colorizedPositions, activeColorizer.palette)
        : null,
    [activeColorizer, colorizedPositions],
  );

  // Until there is something colored (elevation still loading), the plain line
  // stays rather than flashing blank.
  const showColorized = Boolean(
    colorized && (colorized.runs.length || colorized.noData.features.length),
  );

  const isochroneData = useMemo(
    (): FeatureCollection | null =>
      isochrones && {
        type: 'FeatureCollection',
        features: isochrones.map((isochrone) => {
          const bucket = Number(isochrone.properties?.['bucket']);

          return {
            ...isochrone,
            properties: {
              color: isochroneColor(bucket, isochrones.length),
              // Only the outermost ring is filled; the inner ones would stack
              // their fills into an opaque blob.
              filled: bucket === isochrones.length - 1,
            },
          };
        }),
      },
    [isochrones],
  );

  const milestones = useMemo(
    (): PointCollection => ({
      type: 'FeatureCollection',
      features: routeMilestones(alternative, milestonesMode, zoom).map(
        (milestone, i) => ({
          ...milestone,
          properties: {
            id: String(i),
            shape: 'none',
            labelMode: 'permanent',
            labelText: String(milestone.properties.label),
          },
        }),
      ),
    }),
    [alternative, milestonesMode, zoom],
  );

  // A map click sets the point being picked, as in Leaflet.
  useEffect(() => {
    if (!map || window.fmEmbedded || tool !== 'route-planner') {
      return;
    }

    const onClick = ({ lngLat, point, originalEvent }: MapMouseEvent) => {
      if (window.preventMapClick || hitsInteractiveOverlay(map, point)) {
        return;
      }

      // In route mode a new start or finish joins the route with a new leg.
      const direct =
        directLegs &&
        originalEvent.shiftKey &&
        points.length > 0 &&
        pickMode !== null;

      if (direct) {
        trackMatomo(['trackEvent', 'RoutePlanner', 'directLeg']);
      }

      if (pickMode === 'start' || (onlyStart && pickMode !== null)) {
        dispatch(
          routePlannerSetStart({
            lat: lngLat.lat,
            lon: lngLat.lng,
            ...(direct ? { transport: 'manual' } : {}),
          }),
        );
      } else if (pickMode === 'finish') {
        dispatch(
          routePlannerSetFinish({
            lat: lngLat.lat,
            lon: lngLat.lng,
            legTransport: direct ? 'manual' : undefined,
          }),
        );
      }
    };

    map.on('click', onClick);

    return () => {
      map.off('click', onClick);
    };
  }, [map, tool, pickMode, onlyStart, directLegs, points.length, dispatch]);

  const lines = useMemo((): PointCollection => {
    // A leg is selected with the legs it shares a stretch with.
    const stretch =
      selectedSegment === undefined
        ? undefined
        : stretchBounds(points, mode, selectedSegment);

    return {
      type: 'FeatureCollection',
      features: routeLines(alternatives, activeAlternativeIndex, stretch),
    };
  }, [alternatives, activeAlternativeIndex, selectedSegment, points, mode]);

  // A point being dragged, which the store hears only on the drop.
  const [pointDrag, setPointDrag] = useState<{
    index: number;
    at: DragAt;
  } | null>(null);

  // Where on the line a drag would add a point, or the drag has it.
  const [lineGhost, setLineGhost] = useState<DragAt | null>(null);

  const lineDraggingRef = useRef(false);

  const pointData = useMemo((): PointCollection => {
    const features = points.flatMap((stored, i) => {
      const point = pointDrag?.index === i ? pointDrag.at : stored;

      const isStart = i === 0 && !finishOnly;

      const isEnd = mode !== 'roundtrip' && i === points.length - 1;

      const shaping = isShaping(points, i, mode);

      const icon = markerImageId({
        ...(isStart
          ? { faIcon: START_ICON }
          : isEnd
            ? { faIcon: FINISH_ICON }
            : i === 0 || shaping
              ? {}
              : { label: String(stopNumber(i, mode, waypoints, points)) }),
        markerType: shaping ? 'handle' : 'pin',
        color: isStart ? START_COLOR : isEnd ? FINISH_COLOR : WAYPOINT_COLOR,
        glyphColor: turnBacks.has(i) ? TURN_BACK_COLOR : undefined,
        halo: selectedPoint === i ? SELECTION_COLOR : undefined,
      });

      return icon
        ? [
            {
              type: 'Feature' as const,
              geometry: {
                type: 'Point' as const,
                coordinates: [point.lon, point.lat],
              },
              properties: {
                id: String(i),
                icon,
                shape: shaping ? ('handle' as const) : ('pin' as const),
                selected: selectedPoint === i,
                opacity: markerOpacity,
                // The ends over the points between, the shaping ones lowest.
                order: isStart || isEnd ? 10 : shaping ? 0 : 1,
              },
            },
          ]
        : [];
    });

    return { type: 'FeatureCollection', features };
  }, [
    points,
    finishOnly,
    mode,
    waypoints,
    turnBacks,
    selectedPoint,
    markerOpacity,
    pointDrag,
  ]);

  const [hoveredPoint, setHoveredPoint] = useState<number>();

  const [labelHovered, setLabelHovered] = useState(false);

  const layer = (suffix: string) => `${LINES}/${suffix}`;

  useFeatureDrag({
    layers: POINT_LAYERS,
    enabled: !window.fmEmbedded,
    canDrag: (id) => routePlannerToolActive || selectedPoint === Number(id),
    onStart: () => setLineGhost(null),
    onMove: (id, at) => setPointDrag({ index: Number(id), at }),
    onDrop: (id, at) => {
      setPointDrag(null);

      const position = Number(id);

      const point = points[position];

      if (point) {
        dispatch(
          routePlannerSetPoint({
            position,
            point: { lat: at.lat, lon: at.lon, transport: point.transport },
          }),
        );
      }
    },
    onCancel: () => setPointDrag(null),
  });

  const lineDraggable =
    !window.fmEmbedded && !onlyStart && routePlannerToolActive;

  useFeatureDrag({
    layers: [layer('hit')],
    // To the points over it, the data viewer's selected one dragged too.
    yieldTo: [...POINT_LAYERS, `${DATA_VIEWER_SOURCE}/selected-markers`],
    enabled: lineDraggable,
    onStart: () => {
      lineDraggingRef.current = true;
    },
    onMove: (_, at) => setLineGhost(at),
    onDrop: (id, at) => {
      lineDraggingRef.current = false;

      setLineGhost(null);

      const [, leg = 0] = id.split('/').map(Number);

      dispatch(
        routePlannerAddPoint({
          point: {
            lat: at.lat,
            lon: at.lon,
            // Dragging the line is fine-tuning it.
            ...(mode === 'route' && { shaping: true }),
          },
          position: leg,
        }),
      );
    },
    onCancel: () => {
      lineDraggingRef.current = false;

      setLineGhost(null);
    },
  });

  // Where a drag would add a point, under a hovering mouse.
  useEffect(() => {
    if (!map || !lineDraggable || !hoverQuery.matches) {
      return;
    }

    const id = `${LINES}/hit`;

    const handleMove = (e: MapLayerMouseEvent) => {
      // Nor under anything dragged across the line.
      if (lineDraggingRef.current || isMapDragging()) {
        return;
      }

      // Nor over a point, whose press drags the point.
      if (
        map.queryRenderedFeatures(e.point, {
          layers: POINT_LAYERS.filter((layer) => map.getLayer(layer)),
        }).length > 0
      ) {
        setLineGhost(null);

        return;
      }

      const geometry = e.features?.[0]?.geometry;

      const lines =
        geometry?.type === 'LineString'
          ? [geometry.coordinates]
          : geometry?.type === 'MultiLineString'
            ? geometry.coordinates
            : [];

      const nearest = lines
        .map((line) => nearestOnLine(map, line as [number, number][], e.point))
        .filter((at) => at !== null)
        .map((at) => ({
          at,
          d: Math.hypot(
            map.project([at.lon, at.lat]).x - e.point.x,
            map.project([at.lon, at.lat]).y - e.point.y,
          ),
        }))
        .sort((a, b) => a.d - b.d)[0];

      setLineGhost(nearest?.at ?? null);
    };

    const handleLeave = () => {
      if (!lineDraggingRef.current) {
        setLineGhost(null);
      }
    };

    map.on('mousemove', id, handleMove);

    map.on('mouseleave', id, handleLeave);

    return () => {
      map.off('mousemove', id, handleMove);

      map.off('mouseleave', id, handleLeave);

      setLineGhost(null);
    };
  }, [map, lineDraggable]);

  // A shaping handle in route mode, as the drop adds; a pin otherwise. Not
  // over a point, whose press drags the point.
  const ghostData = useMemo((): PointCollection | null => {
    const icon =
      lineGhost &&
      markerImageId({
        markerType: mode === 'route' ? 'handle' : 'pin',
        color: WAYPOINT_COLOR,
      });

    return lineGhost && icon
      ? {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [lineGhost.lon, lineGhost.lat],
              },
              properties: {
                id: 'ghost',
                icon,
                shape: mode === 'route' ? 'handle' : 'pin',
                selected: false,
                opacity: 0.5,
              },
            },
          ],
        }
      : null;
  }, [lineGhost, mode]);

  const restyleKey = JSON.stringify([lineWidth, lineOpacity, featuresOpacity]);

  useTerrainRestyle(LINES, restyleKey);

  useTerrainRestyle(ISOCHRONES, restyleKey);

  useTerrainRestyle(`${COLORIZE}/no-data`, restyleKey);

  const handleLineClick = (id: string) => {
    const [alt = 0, leg = 0] = id.split('/').map(Number);

    if (alt !== activeAlternativeIndex) {
      dispatch(routePlannerSetActiveAlternativeIndex(alt));
    }

    // A stretch is named by its first leg.
    dispatch(
      selectFeature({
        type: 'route-leg',
        id: stretchBounds(points, mode, leg)[0],
      }),
    );
  };

  // Embedded, a point shows its tooltip and selects nothing, as in Leaflet.
  const handlePointClick = (id: string) => {
    if (window.fmEmbedded) {
      return;
    }

    const position = Number(id);

    if (selectedPoint !== position) {
      dispatch(selectFeature({ type: 'route-point', id: position }));
    }
  };

  const summary = summaryFigures({ alternative, points, mode });

  // The finish's label opens the itinerary of a route in order, unless another
  // tool owns map clicks.
  const opens =
    mode === 'route' &&
    !window.fmEmbedded &&
    (tool === null || tool === 'route-planner');

  // Where the route's own label sits: the finish, or a round trip's start.
  const labelAt = mode === 'roundtrip' ? 0 : points.length - 1;

  const labelPoint =
    pointDrag?.index === labelAt ? pointDrag.at : points[labelAt];

  const showsSummary = labelHovered || hoveredPoint === labelAt;

  const hovered = hoveredPoint === undefined ? undefined : points[hoveredPoint];

  const hoverTooltip = (() => {
    if (
      hoveredPoint === undefined ||
      !hovered ||
      hoveredPoint === labelAt ||
      pointDrag
    ) {
      return null;
    }

    const i = hoveredPoint;

    if (mode === 'roundtrip' && i === points.length - 1) {
      return <RouteSummary {...pointFigures(points.length - 2, route())} />;
    }

    if (i === 0 && !finishOnly) {
      return null;
    }

    if (isShaping(points, i, mode)) {
      return turnBacks.has(i) ? <Text m={rpm} k="shaping.turnsBack" /> : null;
    }

    const times = schedule?.times?.[i];

    return (
      <RouteSummary
        {...pointFigures(i - 1, route())}
        // Not on a finish-only route's start, which is reached by no leg.
        arrival={i > 0 ? times?.arrival : undefined}
        // Only where a stop holds the route there.
        leave={times?.leave !== times?.arrival ? times?.leave : undefined}
      />
    );
  })();

  function route() {
    return { alternative, points, mode, waypoints };
  }

  const opacity = lineOpacity * featuresOpacity;

  const isLine: ExpressionSpecification = [
    '==',
    ['geometry-type'],
    'LineString',
  ];

  return (
    <>
      <HoverSpot />

      <PointsOverlay
        id={LINES}
        data={lines}
        interactive={interactive}
        onClick={handleLineClick}
        hitLayers={[layer('hit')]}
      >
        {/* The casing, and a selected stretch's in the selection's color. */}
        <Layer
          id={layer('casing')}
          source={LINES}
          type="line"
          beforeId={SLOTS.halo}
          filter={isLine}
          layout={{
            'line-cap': 'round',
            'line-join': 'round',
            'line-sort-key': ['get', 'order'],
          }}
          paint={{
            'line-color': ['case', isSelected, SELECTION_COLOR, HALO_COLOR],
            'line-width': lineWidth + HALO_WIDTH,
            'line-opacity': [
              'case',
              isSelected,
              HALO_OPACITY * featuresOpacity,
              opacity,
            ],
          }}
        />

        <Layer
          id={layer('lines')}
          source={LINES}
          type="line"
          beforeId={SLOTS.lines}
          // The colorized line stands for the active one's, but where routing
          // failed: those metres it leaves unpainted.
          filter={
            showColorized
              ? [
                  'all',
                  isLine,
                  ['any', ['!', ['get', 'active']], ['get', 'error']],
                ]
              : isLine
          }
          layout={{
            'line-cap': 'round',
            'line-join': 'round',
            'line-sort-key': ['get', 'order'],
          }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': lineWidth,
            'line-opacity': opacity,
            'line-dasharray': [
              'case',
              ['get', 'dotted'],
              ['literal', lineDashArray([0, 10], lineWidth, 'round') ?? [1, 0]],
              ['literal', [1, 0]],
            ],
          }}
        />

        {/* Clicks within the casing; connectors take none. */}
        <Layer
          id={layer('hit')}
          source={LINES}
          type="line"
          beforeId={SLOTS.lines}
          filter={['all', isLine, ['!', ['get', 'connector']]]}
          paint={{
            'line-color': '#000',
            'line-opacity': 0,
            'line-width': lineWidth + HALO_WIDTH,
          }}
        />
      </PointsOverlay>

      {isochroneData && (
        <Source id={ISOCHRONES} type="geojson" data={isochroneData}>
          <Layer
            id={`${ISOCHRONES}/fill`}
            type="fill"
            beforeId={SLOTS.lines}
            filter={['get', 'filled']}
            paint={{
              'fill-color': ['get', 'color'],
              'fill-opacity': ISOCHRONE_FILL_OPACITY * opacity,
            }}
          />

          <Layer
            id={`${ISOCHRONES}/line`}
            type="line"
            beforeId={SLOTS.lines}
            paint={{
              'line-color': ['get', 'color'],
              'line-width': lineWidth,
              'line-opacity': opacity,
            }}
          />
        </Source>
      )}

      {colorized && showColorized && (
        <Source
          id={`${COLORIZE}/no-data`}
          type="geojson"
          data={colorized.noData}
        >
          <Layer
            id={`${COLORIZE}/no-data`}
            type="line"
            beforeId={SLOTS.lines}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': NO_DATA_COLOR,
              'line-width': Math.max(1, lineWidth - 2),
              'line-opacity': NO_DATA_OPACITY * opacity,
            }}
          />
        </Source>
      )}

      {colorized?.runs.map((run) => (
        <ColorizedRunLayer
          key={run.index}
          id={`${COLORIZE}/${run.index}`}
          run={run}
          width={lineWidth}
          opacity={opacity}
        />
      ))}

      {ghostData && (
        <PointsOverlay
          id="fm-route-ghost"
          data={ghostData}
          interactive={false}
          onClick={ignoreClick}
        />
      )}

      {milestones.features.length > 0 && (
        <PointsOverlay
          id={MILESTONES}
          data={milestones}
          interactive={false}
          onClick={ignoreClick}
        />
      )}

      <PointsOverlay
        id={POINTS}
        data={pointData}
        interactive={window.fmEmbedded || interactive}
        onClick={handlePointClick}
        onHover={(id) => setHoveredPoint(id === null ? undefined : Number(id))}
        ordered
      />

      {hovered && hoverTooltip && hoveredPoint !== undefined && (
        <MapTooltip
          lat={hovered.lat}
          lon={hovered.lon}
          above={
            isShaping(points, hoveredPoint, mode) ? HANDLE_ABOVE : PIN_ABOVE
          }
        >
          {hoverTooltip}
        </MapTooltip>
      )}

      {summary && labelPoint && (
        <MapTooltip
          lat={labelPoint.lat}
          lon={labelPoint.lon}
          above={PIN_ABOVE}
          onClick={opens ? () => openRoutePanel('itinerary') : undefined}
          onHover={setLabelHovered}
        >
          {showsSummary ? (
            <RouteSummary
              {...summary}
              withStops={schedule?.withStops}
              arrival={schedule?.end}
            />
          ) : (
            <RouteLabel
              distance={summary.distance}
              duration={schedule?.withStops ?? summary.duration}
              arrival={schedule?.end}
            />
          )}
        </MapTooltip>
      )}
    </>
  );
}
