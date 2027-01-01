import { selectFeature } from '@app/store/actions.js';
import {
  activeMapToolSelector,
  drawingLineSelector,
  inspectingSelector,
  pointerOwnedSelector,
  snappingSelector,
} from '@app/store/selectors.js';
import { DATA_VIEWER_SOURCE } from '@features/dataViewer/model/dataViewerFeatures.js';
import { RANGE_LAYER } from '@features/elevationChart/rangeLayer.js';
import { Text } from '@features/l10n/Text.js';
import { clickSnap, type SnapRules } from '@features/map/clickSnap.js';
import { isSnapping } from '@features/map/clickThrough.js';
import { ColorizedNoDataLayer } from '@features/map/maplibre/overlays/ColorizedNoDataLayer.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import {
  nearestOnLines,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { useLayerOrder } from '@features/map/maplibre/overlays/layerOrder.js';
import { wholeDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import { featuresAt } from '@features/map/maplibre/overlays/overlayInteraction.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { bandSlot, SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMenuPlace } from '@features/map/menuPlace.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { useFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import {
  colorizeGeometrySource,
  paletteOf,
} from '@shared/colorizers/colorize.js';
import { colorizedRuns } from '@shared/colorizers/colorizedRuns.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useZoomColorize } from '@shared/colorizers/useZoomColorize.js';
import { markerShape } from '@shared/components/MarkerIcon.js';
import {
  lineSegments,
  nearLon,
  sameLatLon,
  wrapLon,
} from '@shared/geoutils.js';
import {
  HALO_COLOR,
  HALO_OPACITY,
  HALO_WIDTH,
  SELECTION_COLOR,
} from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { canHover } from '@shared/platform.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import type { LatLon } from '@shared/types/common.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { Feature, LineString } from 'geojson';
import type {
  ExpressionSpecification,
  LineLayerSpecification,
  MapLayerMouseEvent,
} from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { FaCloudSun, FaPlay, FaStop } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useRouteColorizeMode } from '../hooks/useRouteColorizeMode.js';
import { useOpenRoutePanel } from '../hooks/useRoutePanel.js';
import { useRouteHeights } from '../hooks/useRouteProfile.js';
import { useRouteSchedule } from '../hooks/useRouteSchedule.js';
import { useSetRoutePoint } from '../hooks/useSetRoutePoint.js';
import { useTurnBacks } from '../hooks/useTurnBacks.js';
import { useHoverSpot } from '../hoverSpot.js';
import {
  isOwnRoute,
  parseRouteLineId,
  ROUTE_GHOST_SOURCE,
  ROUTE_LINES_SOURCE,
  ROUTE_POINTS_LAYER,
  ROUTE_POINTS_SOURCE,
  routePointOf,
} from '../mapSources.js';
import {
  type PickMode,
  routePlannerAddPoint,
  routePlannerSetActiveAlternativeIndex,
  routePlannerSetPoint,
} from '../model/actions.js';
import { routeColorizeFeatures } from '../model/pathDetails.js';
import {
  directLegsSelector,
  isStartOnly,
  routeUpToDateSelector,
} from '../model/reducer.js';
import { STEP_MODE_COLORS, WAYPOINT_COLORS } from '../model/routeColors.js';
import { pointFigures, summaryFigures } from '../model/routeFigures.js';
import {
  routeLines,
  routePointMarkers,
  straightLegStart,
} from '../model/routeMapFeatures.js';
import { routeSunSelector, sunOptionsSelector } from '../model/routeSun.js';
import { isShaping, stretchBounds } from '../model/shaping.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { maneuverIcon } from './maneuverIcon.js';
import { RouteIsochrones } from './RouteIsochrones.js';
import { RouteLineReadout } from './RouteLineReadout.js';
import { RouteMilestones } from './RouteMilestones.js';
import {
  RouteDeparture,
  RouteElevation,
  RouteLabel,
  RouteSummary,
} from './RouteSummary.js';

const LINES = ROUTE_LINES_SOURCE;

const POINTS = ROUTE_POINTS_SOURCE;

const COLORIZE = 'fm-route-colorize';

const NEXT_LEG = 'fm-route-next-leg';

// Takes the clicks and drags of the line.
const HIT_LAYER = `${LINES}/hit`;

// The glyph of a shaping point the route turns back at.
const TURN_BACK_COLOR = '#f0ad4e';

const END_ICONS = {
  start: <FaPlay color={WAYPOINT_COLORS.start} />,
  finish: <FaStop color={WAYPOINT_COLORS.finish} />,
};

// How far above its point a tooltip's arrow sits: a pin's head, a handle's.
const PIN_ABOVE = -markerShape('pin').labelAnchor[1];

const HANDLE_ABOVE = -markerShape('handle').labelAnchor[1];

const isSelected: ExpressionSpecification = ['get', 'selected'];

const isLine: ExpressionSpecification = ['==', ['geometry-type'], 'LineString'];

const LINE_LAYOUT: LineLayerSpecification['layout'] = {
  'line-cap': 'round',
  'line-join': 'round',
  'line-sort-key': ['get', 'order'],
};

const SNAP_RULES: SnapRules = { skip: isOwnRoute };

const POINT_LAYERS = [ROUTE_POINTS_LAYER];

/**
 * Marks where a click would put the next point, on a snapped place or another
 * point, and the leg to it if a straight one.
 */
function NextPoint({
  picking,
  over,
  onFrom,
  from: clickFrom,
  menuFrom,
  color,
}: {
  picking: boolean;
  /** The route's point under the pointer that a click with Ctrl or Cmd repeats. */
  over: LatLon | undefined;
  /** Over the point the new leg would start from, a click on which adds none. */
  onFrom: boolean;
  /** Where the new leg would start. */
  from: LatLon | undefined;
  /** The same for the context menu's items: the finish. */
  menuFrom: LatLon | undefined;
  color: string;
}): ReactElement | null {
  const { at, snapped, through, shift, taken } = useSnappedCursor(
    picking && !onFrom,
    SNAP_RULES,
  );

  const menuPlace = useMenuPlace();

  const from = menuPlace ? menuFrom : clickFrom;

  const width = useAppSelector((state) => state.routePlannerSettings.lineWidth);

  const directLegs = useAppSelector(directLegsSelector);

  const straight = useAppSelector(
    ({ routePlanner: { mode, transportType } }) =>
      mode === 'route' && transportTypeDefs[transportType].api === 'manual',
  );

  const repeated = at && through ? over : undefined;

  const dotAt = repeated ?? (snapped ? at : undefined);

  // A tap leaves its place behind.
  const pointerAt = taken || !canHover() ? undefined : (repeated ?? at);

  const to = menuPlace === undefined ? pointerAt : menuPlace;

  // The menu's items don't read Shift.
  const leg: Feature<LineString> | null =
    from && to && (straight || (shift && directLegs && !menuPlace))
      ? {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [from.lon, from.lat],
              [nearLon(to.lon, from.lon), to.lat],
            ],
          },
        }
      : null;

  return (
    <>
      {picking && leg && (
        <Source id={NEXT_LEG} type="geojson" data={leg}>
          <Layer
            id={`${NEXT_LEG}/casing`}
            type="line"
            beforeId={SLOTS.points}
            layout={{ 'line-cap': 'round' }}
            paint={{
              'line-color': HALO_COLOR,
              'line-opacity': 0.6,
              'line-width': width + HALO_WIDTH,
            }}
          />

          <Layer
            id={NEXT_LEG}
            type="line"
            beforeId={SLOTS.points}
            layout={{ 'line-cap': 'round' }}
            paint={{
              'line-color': STEP_MODE_COLORS.manual,
              'line-width': width,
              'line-dasharray': [0, 10 / width],
            }}
          />
        </Source>
      )}

      {/* The menu has a dot of its own. */}
      {dotAt && menuPlace === undefined && (
        <SnapDot id="fm-snap-route" at={dotAt} color={color} />
      )}
    </>
  );
}

/** Where the row hovered in the route panel is. */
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

  return data && <PointsOverlay id="fm-route-hover" data={data} />;
}

/** The route as drawn and its points. */
export function RoutePlannerResult(): ReactElement {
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

  const featuresOpacity = useFeatureOpacity('route');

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

  const inspecting = useAppSelector(inspectingSelector);

  const setRoutePoint = useSetRoutePoint();

  const schedule = useRouteSchedule();

  const turnBacks = useTurnBacks();

  const openRoutePanel = useOpenRoutePanel();

  const routePlannerToolActive =
    tool === 'route-planner' ||
    selectedPoint !== undefined ||
    selectedSegment !== undefined;

  const interactive = inspecting || routePlannerToolActive;

  // An embed's line click only switches the alternative.
  const linesInteractive =
    interactive && (!window.fmEmbedded || alternatives.length > 1);

  const onlyStart = isStartOnly({ transportType, mode });

  const alternative = alternatives[activeAlternativeIndex];

  const upToDate = useAppSelector(routeUpToDateSelector);

  const zoom = useAppSelector((state) => state.map.zoom);

  const colorizeBy = useRouteColorizeMode();

  const renderGeojson = useAppSelector(
    (state) => state.routePlanner.renderGeojson,
  );

  const sun = useAppSelector(routeSunSelector);

  const sunOptions = useAppSelector(sunOptionsSelector);

  const activeColorizer = colorizeBy ? colorizers[colorizeBy] : null;

  // Only the active alternative, from the densified line once an elevation
  // mode has it; the casing shows as its edges.
  const colorizeFeatures = useMemo(
    () =>
      activeColorizer
        ? routeColorizeFeatures(
            alternative,
            colorizeGeometrySource(activeColorizer, renderGeojson),
            sun?.details,
          )
        : [],
    [activeColorizer, renderGeojson, alternative, sun],
  );

  const colorizedPositions = useZoomColorize(
    activeColorizer,
    colorizeFeatures,
    zoom,
  );

  const colorized = useMemo(
    () =>
      activeColorizer
        ? colorizedRuns(
            colorizedPositions,
            paletteOf(activeColorizer, sunOptions),
          )
        : null,
    [activeColorizer, colorizedPositions, sunOptions],
  );

  // Until there is something colored (elevation still loading), the plain line
  // stays rather than flashing blank.
  const showColorized = Boolean(
    colorized && (colorized.runs.length || colorized.noData.features.length),
  );

  // The pointer is then the drawing's, its clicks and the figures under it: a
  // line continued leaves the planner open.
  const drawing = useAppSelector(drawingLineSelector);

  const picking = tool === 'route-planner' && !drawing && !window.fmEmbedded;

  /** What a click sets. */
  const nextEnd = onlyStart
    ? 'start'
    : (pickMode ?? (points.length > 0 && !finishOnly ? 'finish' : 'start'));

  /** The point a new leg would start from. */
  const startsFrom = nextEnd === 'start' ? 0 : points.length - 1;

  const snapping = useAppSelector(snappingSelector);

  useMapClick(({ point, at, event, feature }) => {
    if (!pickMode) {
      return;
    }

    const over = routePointOf(feature);

    if (over !== undefined) {
      // The point the new leg would start from.
      if (over === startsFrom) {
        return;
      }

      trackMatomo(['trackEvent', 'RoutePlanner', 'addOverPoint']);
    }

    const snap =
      over === undefined && isSnapping(snapping, event)
        ? clickSnap(point, SNAP_RULES)
        : undefined;

    const place = snap && wrapLon(snap);

    const from = points[startsFrom];

    if (place && from && sameLatLon(from, place)) {
      return;
    }

    setRoutePoint(
      nextEnd,
      (over === undefined ? undefined : points[over]) ?? place ?? at,
      event.shiftKey,
    );
  }, picking);

  // A leg is selected with the legs it shares a stretch with.
  const [firstLeg, lastLeg] =
    selectedSegment === undefined
      ? []
      : stretchBounds(points, mode, selectedSegment);

  const lines = useMemo(
    (): PointCollection => ({
      type: 'FeatureCollection',
      features: routeLines(
        alternatives,
        activeAlternativeIndex,
        firstLeg === undefined || lastLeg === undefined
          ? undefined
          : [firstLeg, lastLeg],
      ),
    }),
    [alternatives, activeAlternativeIndex, firstLeg, lastLeg],
  );

  // A point being dragged, which the store hears only on the drop.
  const [pointDrag, setPointDrag] = useState<{
    index: number;
    at: LatLon;
  } | null>(null);

  // Where on the line a drag would add a point, or the drag has it.
  const [lineGhost, setLineGhost] = useState<LatLon | null>(null);

  const lineDraggingRef = useRef(false);

  const pointData = useMemo((): PointCollection => {
    const features = routePointMarkers(points, {
      finishOnly,
      mode,
      waypoints,
    }).flatMap(({ kind, number, shaping, order }, i) => {
      const point = pointDrag?.index === i ? pointDrag.at : points[i]!;

      const shape = shaping ? ('handle' as const) : ('pin' as const);

      const icon = markerImageId({
        ...(kind === 'stop'
          ? { label: number?.toString() }
          : { faIcon: END_ICONS[kind] }),
        markerType: shape,
        color: WAYPOINT_COLORS[kind],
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
                shape,
                selected: selectedPoint === i,
                opacity: markerOpacity,
                order,
                // Whether it has a tooltip.
                told: !shaping || turnBacks.has(i),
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

  // A leg of no length; elsewhere a point may repeat, as where a loop closes.
  const isBeside = (at: LatLon, before: number, after: number) =>
    points.some(
      (point, i) =>
        (mode === 'route'
          ? i === before || i === after
          : i <= before || i >= after) && sameLatLon(point, wrapLon(at)),
    );

  useFeatureDrag({
    layers: POINT_LAYERS,
    enabled: !window.fmEmbedded,
    skipSnap: (_, feature) => isOwnRoute(feature),
    canSnapTo: (id, at) => !isBeside(at, Number(id) - 1, Number(id) + 1),
    canDrag: (id) => routePlannerToolActive || selectedPoint === Number(id),
    onStart: () => setLineGhost(null),
    onMove: (id, at) => setPointDrag({ index: Number(id), at }),
    onEnd: () => setPointDrag(null),
    onDrop: (id, at) => {
      const position = Number(id);

      const point = points[position];

      if (point) {
        dispatch(
          routePlannerSetPoint({
            position,
            point: { ...wrapLon(at), transport: point.transport },
          }),
        );
      }
    },
  });

  const lineDraggable =
    !window.fmEmbedded && !onlyStart && routePlannerToolActive;

  useFeatureDrag({
    layers: [HIT_LAYER],
    // To the points over it, the data viewer's too.
    yieldTo: [...POINT_LAYERS, `${DATA_VIEWER_SOURCE}/markers`],
    enabled: lineDraggable,
    skipSnap: (_, feature) => isOwnRoute(feature),
    canSnapTo: (id, at) => {
      const { leg } = parseRouteLineId(id);

      return !isBeside(at, leg, leg + 1);
    },
    onStart: () => {
      lineDraggingRef.current = true;
    },
    onMove: (_, at) => setLineGhost(at),
    onEnd: () => {
      lineDraggingRef.current = false;

      setLineGhost(null);
    },
    onDrop: (id, at) => {
      const { leg } = parseRouteLineId(id);

      dispatch(
        routePlannerAddPoint({
          point: {
            ...wrapLon(at),
            // Dragging the line is fine-tuning it.
            ...(mode === 'route' && { shaping: true }),
          },
          position: leg,
        }),
      );
    },
  });

  // Where a drag would add a point, under a hovering mouse.
  useEffect(() => {
    if (!map || !lineDraggable || !canHover()) {
      return;
    }

    const handleMove = (e: MapLayerMouseEvent) => {
      // Nor under anything dragged across the line.
      if (lineDraggingRef.current || isMapDragging()) {
        return;
      }

      // Nor over a point, whose press drags the point.
      if (featuresAt(map, e.point, POINT_LAYERS).length > 0) {
        setLineGhost(null);

        return;
      }

      const geometry = e.features?.[0]?.geometry;

      setLineGhost(
        geometry?.type === 'LineString' || geometry?.type === 'MultiLineString'
          ? nearestOnLines(map, lineSegments(geometry), e.point)
          : null,
      );
    };

    const handleLeave = () => {
      if (!lineDraggingRef.current) {
        setLineGhost(null);
      }
    };

    map.on('mousemove', HIT_LAYER, handleMove);

    map.on('mouseleave', HIT_LAYER, handleLeave);

    return () => {
      map.off('mousemove', HIT_LAYER, handleMove);

      map.off('mouseleave', HIT_LAYER, handleLeave);

      setLineGhost(null);
    };
  }, [map, lineDraggable]);

  // A shaping handle in route mode, as the drop adds; a pin otherwise. Not
  // over a point, whose press drags the point.
  const ghostData = useMemo((): PointCollection | null => {
    const shape = mode === 'route' ? 'handle' : 'pin';

    const icon =
      lineGhost &&
      markerImageId({ markerType: shape, color: WAYPOINT_COLORS.stop });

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
                shape,
                selected: false,
                opacity: 0.5,
              },
            },
          ],
        }
      : null;
  }, [lineGhost, mode]);

  useTerrainRestyle(
    LINES,
    JSON.stringify([lineWidth, lineOpacity, featuresOpacity]),
  );

  const handleLineClick = (id: string) => {
    const { alt, leg } = parseRouteLineId(id);

    if (alt !== activeAlternativeIndex) {
      dispatch(routePlannerSetActiveAlternativeIndex(alt));
    }

    if (window.fmEmbedded) {
      return;
    }

    // A stretch is named by its first leg.
    dispatch(
      selectFeature({
        type: 'route-leg',
        id: stretchBounds(points, mode, leg)[0],
      }),
    );
  };

  // Embedded, a point shows its tooltip and selects nothing.
  const handlePointClick = (id: string) => {
    if (window.fmEmbedded) {
      return;
    }

    const position = Number(id);

    if (selectedPoint !== position) {
      dispatch(selectFeature({ type: 'route-point', id: position }));
    }
  };

  const heights = useRouteHeights(hoveredPoint !== undefined || labelHovered);

  const summary = summaryFigures({ alternative, points, mode, heights });

  // The finish's tooltip opens the itinerary of a route in order, unless another
  // tool owns map clicks.
  const opens =
    mode === 'route' &&
    !window.fmEmbedded &&
    (tool === null || tool === 'route-planner');

  const handleTooltipClick = () => {
    // Without the tool, the panel shows only with a part of the route selected.
    if (tool === null) {
      handlePointClick(String(labelAt));
    }

    openRoutePanel('itinerary');
  };

  // Where the route's own tooltip sits: the finish, or a round trip's start.
  const labelAt = mode === 'roundtrip' ? 0 : points.length - 1;

  const labelPoint =
    pointDrag?.index === labelAt ? pointDrag.at : points[labelAt];

  const showsSummary = !drawing && (labelHovered || hoveredPoint === labelAt);

  // A label unmounted under the pointer doesn't tell it left.
  if (labelHovered && (!summary || drawing)) {
    setLabelHovered(false);
  }

  const hovered = hoveredPoint === undefined ? undefined : points[hoveredPoint];

  const route = { alternative, points, mode, waypoints, heights };

  const legStart = (end: PickMode) =>
    straightLegStart(points, upToDate ? alternative : undefined, end);

  const pointTooltip = (i: number): ReactElement | null => {
    if (i === labelAt || pointDrag || drawing) {
      return null;
    }

    if (mode === 'roundtrip' && i === points.length - 1) {
      return <RouteSummary {...pointFigures(i - 1, route)} />;
    }

    if (i === 0 && !finishOnly) {
      const ele = heights[0]?.ele;

      return schedule || ele !== undefined ? (
        <div>
          {ele !== undefined && <RouteElevation ele={ele} />}

          {schedule && <RouteDeparture time={schedule.departure} />}
        </div>
      ) : null;
    }

    if (isShaping(points, i, mode)) {
      return turnBacks.has(i) ? <Text m={rpm} k="shaping.turnsBack" /> : null;
    }

    // Not on a finish-only route's start, which is reached by no leg.
    const times = i > 0 ? schedule?.times?.[i] : undefined;

    const stops = times && times.leave !== times.arrival;

    return (
      <RouteSummary
        {...pointFigures(i - 1, route)}
        {...(stops ? times : { passing: times?.arrival })}
      />
    );
  };

  const hoverTooltip =
    hovered && hoveredPoint !== undefined ? pointTooltip(hoveredPoint) : null;

  const opacity = lineOpacity * featuresOpacity;

  const charted = useAppSelector(
    (state) => state.elevationChart.target?.type === 'route-planner',
  );

  const pointerOwned = useAppSelector(pointerOwnedSelector);

  // The chart has a readout of its own.
  const readsLine =
    !charted &&
    !drawing &&
    !pointerOwned &&
    !pointDrag &&
    (tool === null || tool === 'route-planner');

  useLayerOrder(
    charted ? [RANGE_LAYER, layer('lines')] : [],
    bandSlot('route', 'lines'),
  );

  return (
    <>
      <HoverSpot />

      <NextPoint
        picking={picking && pickMode !== null}
        over={hovered}
        onFrom={hoveredPoint === startsFrom}
        from={legStart(nextEnd)}
        menuFrom={legStart('finish')}
        color={WAYPOINT_COLORS[nextEnd]}
      />

      <PointsOverlay
        id={LINES}
        band="route"
        data={lines}
        interactive={linesInteractive}
        snapTarget
        onClick={handleLineClick}
        hitLayers={[HIT_LAYER]}
      >
        {/* The casing, and a selected stretch's in the selection's color; under
            all the stretches, as its round ends would cover the next ones. */}
        <Layer
          id={layer('casing')}
          source={LINES}
          type="line"
          beforeId={bandSlot('route', 'casing')}
          filter={isLine}
          layout={LINE_LAYOUT}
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
          beforeId={bandSlot('route', 'lines')}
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
          layout={LINE_LAYOUT}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': lineWidth,
            'line-opacity': opacity,
            'line-dasharray': [
              'case',
              ['get', 'dotted'],
              ['literal', wholeDashArray([0, 10 / lineWidth])],
              ['literal', [1, 0]],
            ],
          }}
        />

        {/* Clicks within the casing; connectors take none. */}
        <Layer
          id={HIT_LAYER}
          source={LINES}
          type="line"
          beforeId={bandSlot('route', 'over')}
          filter={['all', isLine, ['!', ['get', 'connector']]]}
          paint={{
            'line-color': '#000',
            'line-opacity': 0,
            'line-width': lineWidth + HALO_WIDTH,
          }}
        />
      </PointsOverlay>

      <RouteIsochrones width={lineWidth} opacity={opacity} />

      {colorized && showColorized && (
        <ColorizedNoDataLayer
          id={`${COLORIZE}/no-data`}
          slot={bandSlot('route', 'colorized')}
          data={colorized.noData}
          width={Math.max(1, lineWidth - 2)}
          opacity={opacity}
        />
      )}

      {colorized?.runs.map((run) => (
        <ColorizedRunLayer
          key={run.index}
          id={`${COLORIZE}/${run.index}`}
          slot={bandSlot('route', 'colorized')}
          run={run}
          width={lineWidth}
          opacity={opacity}
        />
      ))}

      {ghostData && <PointsOverlay id={ROUTE_GHOST_SOURCE} data={ghostData} />}

      {alternative && readsLine && (
        <RouteLineReadout
          hitLayer={HIT_LAYER}
          alternative={alternative}
          above={
            !lineGhost
              ? lineWidth / 2 + 2
              : mode === 'route'
                ? HANDLE_ABOVE
                : PIN_ABOVE
          }
        />
      )}

      <RouteMilestones alternative={alternative} />

      <PointsOverlay
        id={POINTS}
        band="route"
        data={pointData}
        interactive={interactive}
        snapTarget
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

      {/* Always there in an embed, which has no route panel. */}
      {summary && labelPoint && (showsSummary || window.fmEmbedded) && (
        <MapTooltip
          lat={labelPoint.lat}
          lon={labelPoint.lon}
          above={PIN_ABOVE}
          onClick={opens ? handleTooltipClick : undefined}
          onHover={setLabelHovered}
        >
          {showsSummary ? (
            <>
              {labelAt === 0 && schedule && (
                <RouteDeparture time={schedule.departure} />
              )}

              <RouteSummary
                {...summary}
                withStops={schedule?.withStops}
                arrival={schedule?.end}
              />
            </>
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
