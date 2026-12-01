import { selectFeature } from '@app/store/actions.js';
import {
  activeMapToolSelector,
  selectingModeSelector,
} from '@app/store/selectors.js';
import { Text } from '@features/l10n/Text.js';
import {
  FEATURES_PANE_CLASS,
  useOwnPaneOpacity,
} from '@features/map/hooks/featuresPane.js';
import { useMap } from '@features/map/hooks/useMap.js';
import {
  colorizeGeometrySource,
  colorizerHotlineOptions,
  NO_DATA_COLOR,
  NO_DATA_OPACITY,
  noDataRuns,
  splitOnGaps,
} from '@shared/colorizers/colorize.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useZoomColorize } from '@shared/colorizers/useZoomColorize.js';
import { RichMarker } from '@shared/components/RichMarker.js';
import {
  HALO_COLOR,
  HALO_PANE,
  HALO_UNDER_Z,
  HALO_WIDTH,
  SELECTION_COLOR,
} from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import { along } from '@turf/along';
import { lineString } from '@turf/helpers';
import { length } from '@turf/length';
import type { Feature, LineString, Point } from 'geojson';
import type {
  DragEndEvent,
  LatLng,
  LeafletMouseEvent,
  Polyline as LPolyline,
} from 'leaflet';
import {
  Fragment,
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FaPlay, FaStop } from 'react-icons/fa';
import {
  CircleMarker,
  GeoJSON,
  Pane,
  Polyline,
  Tooltip,
  useMapEvent,
} from 'react-leaflet';
import { Hotline } from 'react-leaflet-hotline';
import { useDispatch } from 'react-redux';
import { useRouteColorizeMode } from '../hooks/useRouteColorizeMode.js';
import { useOpenRoutePanel } from '../hooks/useRoutePanel.js';
import { useRouteSchedule } from '../hooks/useRouteSchedule.js';
import { useTurnBacks } from '../hooks/useTurnBacks.js';
import {
  routePlannerAddPoint,
  routePlannerSetActiveAlternativeIndex,
  routePlannerSetFinish,
  routePlannerSetPoint,
  routePlannerSetStart,
  type StepCoordinate,
} from '../model/actions.js';
import { ISOCHRONE_FILL_OPACITY, isochroneColor } from '../model/isochrones.js';
import { routeColorizeFeatures } from '../model/pathDetails.js';
import { directLegsSelector } from '../model/reducer.js';
import {
  INACTIVE_ALTERNATIVE_COLOR,
  STEP_MODE_COLORS,
  stepModeDashArray,
  stopNumber,
} from '../model/routeColors.js';
import { alternativeCoordinates } from '../model/routeGeometry.js';
import { isShaping, joinStretch, stretchBounds } from '../model/shaping.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { RouteHoverMarker } from './RouteHoverMarker.js';
import classes from './RoutePlannerResult.module.css';
import {
  type RouteFigures,
  RouteLabelTooltip,
  RouteSummary,
} from './RouteSummary.js';

const pointDraggingClassName = classes.dragging;

const hoverQuery = window.matchMedia('(hover: hover)');

/** The glyph of a shaping point the route turns back at. */
const TURN_BACK_COLOR = '#f0ad4e';

// Dedicated pane the route line and colorize canvas render into (declared with
// the `<Pane>` in the render output), so `lineOpacity` can be applied to the
// whole group at once.
const routePaneName = 'fmRoutePlannerRoute';

// The plain casing lives in the shared halo pane instead, in a sub-pane of its
// own carrying the same `lineOpacity` — so the casings of adjacent slices
// composite as one group rather than doubling up at every join. A selected
// leg's casing goes to the shared pane directly, undimmed.
const casingPaneName = 'fmRoutePlannerCasing';

export function RoutePlannerResult(): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const points = useAppSelector((state) => state.routePlanner.points);

  const finishOnly = useAppSelector((state) => state.routePlanner.finishOnly);

  const alternatives = useAppSelector(
    (state) => state.routePlanner.alternatives,
  );

  const waypoints = useAppSelector((state) => state.routePlanner.waypoints);

  const isochrones = useAppSelector((state) => state.routePlanner.isochrones);

  const activeAlternativeIndex = useAppSelector(
    (state) => state.routePlanner.activeAlternativeIndex,
  );

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const mode = useAppSelector((state) => state.routePlanner.mode);

  const colorizeBy = useRouteColorizeMode();

  const lineWidth = useAppSelector(
    (state) => state.routePlannerSettings.lineWidth,
  );

  const lineOpacity = useAppSelector(
    (state) => state.routePlannerSettings.lineOpacity,
  );

  const markerOpacity = useAppSelector(
    (state) => state.routePlannerSettings.markerOpacity,
  );

  const renderGeojson = useAppSelector(
    (state) => state.routePlanner.renderGeojson,
  );

  const timestamp = useAppSelector((state) => state.routePlanner.timestamp);

  const milestonesMode = useAppSelector(
    (state) => state.routePlanner.milestones,
  );

  const schedule = useRouteSchedule();

  const turnBacks = useTurnBacks();

  const openRoutePanel = useOpenRoutePanel();

  const zoom = useAppSelector((state) => state.map.zoom);

  const draggingRef = useRef(false);
  const pointPointerDownRef = useRef(false);

  const [dragLatLng, setDragLatLng] = useState<LatLng>();

  // Where on the hovered line a drag would add a point. Not interactive, or it
  // would cover the line and stop its mousemoves.
  const [ghostLatLng, setGhostLatLng] = useState<LatLng>();

  // Deferred so crossing from one slice to the next doesn't blink it.
  const ghostHideTimer = useRef<number | undefined>(undefined);

  const dragSegment = useRef<number | undefined>(undefined);

  const pickMode = useAppSelector((state) => state.routePlanner.pickMode);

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

  const routePlannerToolActive =
    tool === 'route-planner' ||
    selectedPoint !== undefined ||
    selectedSegment !== undefined;

  const interactive =
    useAppSelector(selectingModeSelector) || routePlannerToolActive;

  const onlyStart =
    transportTypeDefs[transportType]?.api === 'gh' && mode !== 'route';

  const directLegs = useAppSelector(directLegsSelector);

  useMapEvent(
    'click',
    useCallback(
      ({ latlng, originalEvent }: LeafletMouseEvent) => {
        if (
          window.fmEmbedded ||
          draggingRef.current ||
          tool !== 'route-planner'
        ) {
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
              lat: latlng.lat,
              lon: latlng.lng,
              ...(direct ? { transport: 'manual' } : {}),
            }),
          );
        } else if (pickMode === 'finish') {
          dispatch(
            routePlannerSetFinish({
              lat: latlng.lat,
              lon: latlng.lng,
              legTransport: direct ? 'manual' : undefined,
            }),
          );
        }
      },
      [pickMode, dispatch, tool, onlyStart, directLegs, points.length],
    ),
  );

  const milestones = useMemo(() => {
    if (!milestonesMode || !alternatives[activeAlternativeIndex]) {
      return [];
    }

    const coordinates = alternativeCoordinates(
      alternatives[activeAlternativeIndex],
    );

    // a route between identical points has no line to mark
    if (coordinates.length < 2) {
      return [];
    }

    const line = lineString(coordinates);

    const len = length(line);

    if (len <= 0) {
      return [];
    }

    const milestones: Feature<Point>[] = [];

    if (milestonesMode === 'abs') {
      const step =
        zoom > 13
          ? 1
          : zoom > 12
            ? 2
            : zoom > 10
              ? 5
              : zoom > 9
                ? 10
                : zoom > 8
                  ? 20
                  : zoom > 7
                    ? 25
                    : 50;

      for (let d = step; d < len; d += step) {
        const milestone = along(line, d);

        milestone.properties = { label: d };

        milestones.push(milestone);
      }
    } else {
      const pxLen = (len * 2 ** zoom) / 1000;

      const q = 50;

      const steps =
        pxLen < q
          ? pctSeq(50)
          : pxLen < q * 2
            ? pctSeq(25)
            : pxLen < q * 5
              ? pctSeq(10)
              : pxLen < q * 10
                ? pctSeq(5)
                : pxLen < q * 25
                  ? pctSeq(2)
                  : pctSeq(1);

      for (const pct of steps) {
        const milestone = along(line, (len / 100) * pct);

        milestone.properties = { label: pct };

        milestones.push(milestone);
      }
    }

    return milestones;
  }, [activeAlternativeIndex, alternatives, zoom, milestonesMode]);

  const getPointDetails = useCallback(
    (i: number) => {
      let distanceSum = 0;

      let durationSum = 0;

      const ii =
        mode === 'route' ? i : (waypoints[i + 1]?.waypoint_index ?? -10) - 1;

      for (let j = 0; j <= ii; j++) {
        const leg = alternatives[activeAlternativeIndex]?.legs[j];

        if (leg) {
          distanceSum += leg.distance;

          durationSum += leg.duration;
        }
      }

      // From the previous real waypoint, over any shaping points between.
      const stretch =
        ii > 0
          ? joinStretch(
              points,
              mode,
              alternatives[activeAlternativeIndex]?.legs ?? [],
              ii,
            )
          : undefined;

      return {
        distance: distanceSum,
        duration: durationSum,
        distanceDiff: stretch?.metres,
        durationDiff: stretch?.seconds,
      } satisfies RouteFigures;
    },
    [alternatives, activeAlternativeIndex, mode, waypoints, points],
  );

  // The finish's label opens the itinerary of a route in order, unless another
  // tool owns map clicks.
  const opens =
    mode === 'route' &&
    !window.fmEmbedded &&
    (tool === null || tool === 'route-planner');

  const getSummary = useCallback(() => {
    const alternative = alternatives[activeAlternativeIndex];

    const last =
      alternative && alternative.legs.length > 1
        ? joinStretch(
            points,
            mode,
            alternative.legs,
            alternative.legs.length - 1,
          )
        : undefined;

    return alternative?.distance ? (
      <RouteLabelTooltip
        figures={{
          distance: alternative.distance,
          duration: alternative.duration,
          // The last stretch's share, as a waypoint's tooltip gives its own.
          distanceDiff: last?.metres,
          durationDiff: last?.seconds,
        }}
        withStops={schedule?.withStops}
        arrival={schedule?.end}
        onOpen={opens ? () => openRoutePanel('itinerary') : undefined}
      />
    ) : null;
  }, [
    alternatives,
    activeAlternativeIndex,
    schedule,
    opens,
    openRoutePanel,
    mode,
    points,
  ]);

  const handlePointClick = useCallback(
    (position: number) => {
      // also prevent default
      if (selectedPoint !== position) {
        dispatch(selectFeature({ type: 'route-point', id: position }));
      }
    },
    [dispatch, selectedPoint],
  );

  const map = useMap();

  // `lineOpacity` per pane (not per layer) composites each as one group, so the
  // slices making up the line — and those making up its casing — never double
  // up where they meet. The casing's pane is inside the halo pane, which
  // already carries the features' opacity.
  useEffect(() => {
    const pane = map?.getPane(casingPaneName);

    if (pane) {
      pane.style.opacity = String(lineOpacity);
    }
  }, [map, lineOpacity]);

  const routePaneRef = useOwnPaneOpacity(lineOpacity);

  const setPointDraggingUi = useCallback(
    (isDragging: boolean) => {
      draggingRef.current = isDragging;

      map?.getContainer().classList.toggle(pointDraggingClassName, isDragging);
    },
    [map],
  );

  const handlePointDragStart = useCallback(() => {
    setPointDraggingUi(true);
  }, [setPointDraggingUi]);

  const clearPointDraggingUiDeferred = useCallback(() => {
    setTimeout(() => {
      setPointDraggingUi(false);
    });
  }, [setPointDraggingUi]);

  const changeAlternative = useCallback(
    (alternative: number) => {
      // Selecting a segment of the already-active alternative must not
      // re-dispatch: the action clears the cached DEM render line, forcing the
      // colorize processor to re-fetch elevations for no reason.
      if (alternative !== activeAlternativeIndex) {
        dispatch(routePlannerSetActiveAlternativeIndex(alternative));
      }
    },
    [dispatch, activeAlternativeIndex],
  );

  const handlePointDragEnd = useCallback(
    (position: number, event: DragEndEvent) => {
      pointPointerDownRef.current = false;

      clearPointDraggingUiDeferred();

      const { lat, lng: lon } = event.target.getLatLng();

      dispatch(
        routePlannerSetPoint({
          position,
          point: {
            lat,
            lon,
            transport: points[position].transport,
          },
        }),
      );
    },
    [dispatch, points, clearPointDraggingUiDeferred],
  );

  const routePlannerToolActiveRef = useRef(routePlannerToolActive);

  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    routePlannerToolActiveRef.current = routePlannerToolActive;
  }, [routePlannerToolActive]);

  const mouseUpTsRef = useRef(0);

  useEffect(() => {
    if (!map) {
      return;
    }

    let moved = false;

    // this is to prevent map-click on drag-end
    const mapContainerClickHandler = (ev: PointerEvent): void => {
      if (Date.now() < mouseUpTsRef.current + 100) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    };

    map
      .getContainer()
      .addEventListener('click', mapContainerClickHandler, true);

    const handleMouseUp = (e: LeafletMouseEvent) => {
      map.dragging.enable();
      pointPointerDownRef.current = false;

      // Fallback for cases where marker dragend is not emitted.
      clearPointDraggingUiDeferred();

      const segment = dragSegment.current;

      dragSegment.current = undefined;

      if (!moved || segment === undefined) {
        return;
      }

      mouseUpTsRef.current = Date.now();

      dispatch(
        routePlannerAddPoint({
          point: {
            lat: e.latlng.lat,
            lon: e.latlng.lng,
            // Dragging the line is fine-tuning it.
            ...(modeRef.current === 'route' && { shaping: true }),
          },
          position: segment,
        }),
      );

      setDragLatLng(undefined);

      moved = false;
    };

    map.addEventListener('mouseup', handleMouseUp);

    const handleMouseMove = (e: LeafletMouseEvent) => {
      if (
        dragSegment.current === undefined ||
        !routePlannerToolActiveRef.current
      ) {
        return;
      }

      moved = true;

      setDragLatLng(e.latlng);
    };

    map.addEventListener('mousemove', handleMouseMove);

    return () => {
      map.removeEventListener('mouseup', handleMouseUp);
      map.removeEventListener('mousemove', handleMouseMove);
      map.getContainer().classList.remove(pointDraggingClassName);
      map
        .getContainer()
        .removeEventListener('click', mapContainerClickHandler, true);
    };
  }, [map, dispatch, clearPointDraggingUiDeferred]);

  const pointElements = useMemo(
    () =>
      points.map((point, i) => {
        const isStart = i === 0 && !finishOnly;

        const isEnd = mode !== 'roundtrip' && i === points.length - 1;

        const shaping = isShaping(points, i, mode);

        const times = schedule?.times?.[i];

        // `faIcon` and `label` are mutually exclusive on RichMarker.
        const content = isStart
          ? { faIcon: <FaPlay color="#409a40" /> }
          : isEnd
            ? { faIcon: <FaStop color="#d9534f" /> }
            : i === 0 || shaping
              ? {} // start in finishOnly mode: none; a handle draws its own dot
              : { label: stopNumber(i, mode, waypoints, points) };

        return (
          <RichMarker
            key={`pt-${i}`}
            position={{ lat: point.lat, lng: point.lon }}
            opacity={markerOpacity}
            interactive={
              window.fmEmbedded || interactive || selectedPoint === i
            }
            draggable={
              (routePlannerToolActive || selectedPoint === i) &&
              !window.fmEmbedded
            }
            {...content}
            markerType={shaping ? 'handle' : 'pin'}
            color={isStart ? '#409a40' : isEnd ? '#d9534f' : '#3e64d5'}
            // The warning is its glyph's own; the ring stays a waypoint's blue.
            glyphColor={turnBacks.has(i) ? TURN_BACK_COLOR : undefined}
            // Selection is the ring, so the waypoint keeps the color that says
            // which of the three it is.
            halo={selectedPoint === i ? SELECTION_COLOR : undefined}
            // The ends over the points between, the shaping ones lowest.
            zIndexOffset={isStart || isEnd ? 10 : shaping ? 0 : 1}
            eventHandlers={
              window.fmEmbedded
                ? {}
                : {
                    mousedown() {
                      pointPointerDownRef.current = true;
                    },
                    dragstart: handlePointDragStart,
                    dragend(e) {
                      handlePointDragEnd(i, e);
                    },
                    click() {
                      handlePointClick(i);
                    },
                  }
            }
          >
            {i === points.length - 1 /* finish */ ? (
              mode === 'roundtrip' ? (
                <Tooltip direction="top">
                  <RouteSummary {...getPointDetails(points.length - 2)} />
                </Tooltip>
              ) : (
                getSummary()
              )
            ) : i === 0 && !finishOnly /* start */ ? (
              mode === 'roundtrip' && getSummary()
            ) : shaping ? (
              turnBacks.has(i) && (
                <Tooltip direction="top">
                  <Text m={rpm} k="shaping.turnsBack" />
                </Tooltip>
              )
            ) : (
              <Tooltip direction="top" key={points.length}>
                <RouteSummary
                  {...getPointDetails(i - 1)}
                  // Not on a finish-only route's start, which is reached
                  // by no leg.
                  arrival={i > 0 ? times?.arrival : undefined}
                  // Only where a stop holds the route there.
                  leave={
                    times?.leave !== times?.arrival ? times?.leave : undefined
                  }
                />
              </Tooltip>
            )}
          </RichMarker>
        );
      }),
    [
      points,
      routePlannerToolActive,
      interactive,
      selectedPoint,
      mode,
      waypoints,
      finishOnly,
      turnBacks,
      rpm,
      handlePointDragStart,
      getPointDetails,
      handlePointDragEnd,
      handlePointClick,
      getSummary,
      markerOpacity,
      schedule,
    ],
  );

  const activeColorizer = colorizeBy ? colorizers[colorizeBy] : null;

  // Colorize only the active alternative: build one continuous line from its
  // coordinates and split it into gap-free runs the Hotline can draw. The line
  // carries its own white outline, so the route's halo is hidden underneath.
  // Elevation-derived modes use the densified DEM render line once it's ready
  // (`renderGeojson`); otherwise the alternative's own coordinates.
  const colorizeFeatures = useMemo<Feature<LineString>[]>(
    () =>
      activeColorizer
        ? routeColorizeFeatures(
            alternatives[activeAlternativeIndex],
            colorizeGeometrySource(activeColorizer, renderGeojson),
          )
        : [],
    [activeColorizer, renderGeojson, alternatives, activeAlternativeIndex],
  );

  const colorizedPositions = useZoomColorize(
    activeColorizer,
    colorizeFeatures,
    zoom,
  );

  const colorizedRuns = useMemo(
    () => colorizedPositions.flatMap(splitOnGaps),
    [colorizedPositions],
  );

  // Stretches the mode can't value (e.g. missing elevation), drawn in a neutral
  // color so the route stays continuous instead of breaking at the gap.
  const noDataRunsList = useMemo(
    () => colorizedPositions.flatMap(noDataRuns),
    [colorizedPositions],
  );

  // Replace the active alternative's plain line with the Hotline only once
  // colorized (or no-data) runs exist; until then (e.g. elevation still being
  // fetched) the normal line stays visible instead of flashing blank.
  const showColorized = colorizedRuns.length > 0 || noDataRunsList.length > 0;

  // Stable reference so react-leaflet-hotline's options-effect doesn't fire on
  // every render.
  const hotlineOptions = useMemo(
    () => ({
      weight: lineWidth,
      // The white/blue selection outline comes from the wider background halo
      // showing through beneath the canvas, so the hotline carries none.
      outlineWidth: 0,
      ...colorizerHotlineOptions(activeColorizer),
      // Render the colorize canvas into the route pane (a patched
      // react-leaflet-hotline forwards this to its L.Canvas), so it picks up
      // that pane's `lineOpacity`.
      pane: routePaneName,
    }),
    [activeColorizer, lineWidth],
  );

  const paths = useMemo(() => {
    // A leg is selected with the legs it shares a stretch with.
    const selectedStretch =
      selectedSegment === undefined
        ? undefined
        : stretchBounds(points, mode, selectedSegment);

    return alternatives
      .map((alternative, index) => ({
        ...alternative,
        alt: index,
        index: index === activeAlternativeIndex ? -1000 : index,
      }))
      .sort((a, b) => b.index - a.index)
      .map(({ legs, alt }) => (
        <Fragment
          key={`alt-${timestamp}--${activeAlternativeIndex}-${alt}-${selectedStretch}`}
        >
          {legs
            .flatMap((leg, legIndex) =>
              leg.steps.map((step) => ({ legIndex, ...step })),
            )
            .map((routeSlice, i: number) => {
              const selected =
                selectedStretch !== undefined &&
                routeSlice.legIndex >= selectedStretch[0] &&
                routeSlice.legIndex <= selectedStretch[1] &&
                alt === activeAlternativeIndex &&
                !routeSlice.connector;

              return routeSlice.geometry.coordinates.length < 2 ? null : (
                // Background halo: the white/blue outline plus the click/drag
                // hit area for every alternative. When colorizing, the
                // Hotline canvas (its own outline disabled) paints the colored
                // line on top, so the halo shows through as its edges.
                <Polyline
                  key={`slice-${i}-${interactive}`}
                  // A selected leg says so at the halos' own strength: only
                  // the plain casing is the line's own decoration, and only it
                  // fades with the line. Remounted on a selection change by
                  // the `selectedStretch` in the fragment key above, which is
                  // what lets the pane switch take.
                  pane={selected ? HALO_PANE : casingPaneName}
                  interactive={interactive && !routeSlice.connector}
                  ref={bringToFront}
                  positions={routeSlice.geometry.coordinates.map(reverse)}
                  // Width lives in pathOptions (not a top-level prop) so
                  // react-leaflet restyles the layer when it changes; opacity
                  // is applied to the whole casing pane instead.
                  pathOptions={{
                    weight: lineWidth + HALO_WIDTH,
                    color: selected ? SELECTION_COLOR : HALO_COLOR,
                  }}
                  bubblingMouseEvents={false}
                  eventHandlers={{
                    click() {
                      changeAlternative(alt);

                      // A stretch is named by its first leg.
                      dispatch(
                        selectFeature({
                          type: 'route-leg',
                          id: stretchBounds(
                            points,
                            mode,
                            routeSlice.legIndex,
                          )[0],
                        }),
                      );
                    },

                    mousedown() {
                      if (onlyStart || !routePlannerToolActiveRef.current) {
                        return;
                      }

                      setGhostLatLng(undefined);

                      map?.dragging.disable();
                      dragSegment.current = routeSlice.legIndex;
                    },

                    mousemove(e) {
                      if (
                        !map ||
                        onlyStart ||
                        !routePlannerToolActiveRef.current ||
                        dragSegment.current !== undefined ||
                        draggingRef.current ||
                        !hoverQuery.matches
                      ) {
                        return;
                      }

                      window.clearTimeout(ghostHideTimer.current);

                      const p = (e.target as LPolyline).closestLayerPoint(
                        map.latLngToLayerPoint(e.latlng),
                      );

                      setGhostLatLng(p ? map.layerPointToLatLng(p) : e.latlng);
                    },

                    mouseout() {
                      window.clearTimeout(ghostHideTimer.current);

                      ghostHideTimer.current = window.setTimeout(() =>
                        setGhostLatLng(undefined),
                      );
                    },
                  }}
                />
              );
            })}

          {legs
            .flatMap((leg, legIndex) =>
              leg.steps.map((step) => ({ legIndex, ...step })),
            )
            .map((routeSlice, i: number) =>
              routeSlice.geometry.coordinates.length < 2 ||
              // The colorized Hotline canvas replaces the active
              // alternative's foreground line; the halo above carries its
              // outline. A failed leg keeps its line — the canvas leaves
              // those metres unpainted, and nothing else says routing gave up.
              (showColorized &&
                alt === activeAlternativeIndex &&
                routeSlice.mode !== 'error') ? null : (
                // foreground
                <Polyline
                  key={`slice-${timestamp}-${alt}-${i}`}
                  pane={routePaneName}
                  ref={bringToFront}
                  positions={routeSlice.geometry.coordinates.map(reverse)}
                  // Width lives in pathOptions (not a top-level prop) so
                  // react-leaflet restyles the layer when it changes; opacity
                  // is applied to the whole route pane instead.
                  pathOptions={{
                    weight: lineWidth,
                    color:
                      alt !== activeAlternativeIndex
                        ? INACTIVE_ALTERNATIVE_COLOR
                        : STEP_MODE_COLORS[routeSlice.mode],
                  }}
                  dashArray={stepModeDashArray(routeSlice.mode)?.join(', ')}
                  interactive={false}
                  bubblingMouseEvents={false}
                />
              ),
            )}
        </Fragment>
      ));
  }, [
    onlyStart,
    alternatives,
    activeAlternativeIndex,
    showColorized,
    timestamp,
    interactive,
    selectedSegment,
    points,
    mode,
    changeAlternative,
    map,
    dispatch,
    lineWidth,
  ]);

  // A line removed under the cursor sends no mouseout, so its ghost goes here.
  useEffect(() => {
    if (!paths || !routePlannerToolActive) {
      setGhostLatLng(undefined);
    }

    return () => {
      window.clearTimeout(ghostHideTimer.current);

      setGhostLatLng(undefined);
    };
  }, [paths, routePlannerToolActive]);

  return (
    <>
      <RouteHoverMarker />

      {!window.fmEmbedded &&
        routePlannerToolActive &&
        (dragLatLng ?? ghostLatLng) && (
          // A shaping handle in route mode, as the drop adds; a pin otherwise.
          <RichMarker
            interactive={false}
            markerType={mode === 'route' ? 'handle' : 'pin'}
            color="#3e64d5"
            opacity={0.5}
            position={(dragLatLng ?? ghostLatLng)!}
          />
        )}

      {pointElements}

      {/* The route's own casings, grouped apart from the other halos so they
          take `lineOpacity` with the line they belong to. */}
      <Pane
        name={casingPaneName}
        pane={HALO_PANE}
        style={{ zIndex: HALO_UNDER_Z, opacity: lineOpacity }}
      />

      {/* Line and colorize canvas share one pane, so its opacity composites
          them as one group; overlay level, below the markers. */}
      <Pane
        name={routePaneName}
        ref={routePaneRef}
        className={FEATURES_PANE_CLASS}
        style={{ zIndex: 400 }}
      >
        {paths}

        {noDataRunsList.map((run, i) => (
          <Polyline
            // `selectedSegment` is in the key, and the layer brought to front,
            // because selecting a leg re-adds the foreground slices, which
            // share this pane and would otherwise cover this line.
            key={`nodata-${colorizeBy}-${timestamp}-${activeAlternativeIndex}-${selectedSegment}-${i}`}
            pane={routePaneName}
            ref={bringToFront}
            positions={run.map((p): [number, number] => [p.lat, p.lon])}
            pathOptions={{
              weight: Math.max(1, lineWidth - 2),
              color: NO_DATA_COLOR,
              // The pane carries `lineOpacity`; this is the no-data run's own
              // dimming relative to the rest of the line.
              opacity: NO_DATA_OPACITY,
              lineCap: 'round',
            }}
            interactive={false}
          />
        ))}

        {colorizedRuns.map((run, i) => (
          <Hotline
            // `lineWidth` in the key remounts the canvas on a width change, which
            // its options prop doesn't restyle live.
            key={`colorize-${colorizeBy}-${lineWidth}-${timestamp}-${activeAlternativeIndex}-${i}`}
            data={run}
            getVal={(p) => p.point.color}
            getLat={(p) => p.point.lat}
            getLng={(p) => p.point.lon}
            options={hotlineOptions}
          />
        ))}

        {isochrones?.map((isochrone) => (
          // `lineWidth` in the key remounts the ring on a width change, which
          // react-leaflet's GeoJSON doesn't restyle live.
          <GeoJSON
            key={`iso-${timestamp}-${isochrone.properties?.['bucket']}-${lineWidth}`}
            pane={routePaneName}
            interactive={false}
            style={(f) => {
              const bucket = f?.properties['bucket'];

              const color = isochroneColor(bucket, isochrones.length);

              // Only the outermost ring is filled; the inner ones would stack
              // their fills into an opaque blob.
              return bucket === isochrones.length - 1
                ? {
                    weight: lineWidth,
                    color,
                    fillOpacity: ISOCHRONE_FILL_OPACITY,
                  }
                : { weight: lineWidth, fill: false, color };
            }}
            data={isochrone}
          />
        ))}
      </Pane>

      {milestones.map((milestone, i) => (
        <CircleMarker
          radius={0}
          key={i}
          center={reverse(milestone.geometry.coordinates as [number, number])}
        >
          <Tooltip className="compact" direction="right" permanent>
            <div>{milestone.properties?.['label']}</div>
          </Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}

function reverse(c: StepCoordinate) {
  return [c[1], c[0]] as [number, number];
}

function pctSeq(step: number) {
  const arr: number[] = [];

  for (let n = step; n < 100; n += step) {
    arr.push(n);
  }

  return arr;
}

function bringToFront(ele: LPolyline) {
  ele?.bringToFront();
}
