import { selectFeature } from '@app/store/actions.js';
import {
  openDrawToolSelector,
  pointerOwnedSelector,
} from '@app/store/selectors.js';
import { setUrlUpdatingEnabled } from '@app/url/urlUpdating.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { ProfileSlope } from '@features/elevationChart/components/ProfileReadout.js';
import { useColorizedValue } from '@features/elevationChart/hooks/useColorizedValue.js';
import { profilePointAtPlace } from '@features/elevationChart/profilePoint.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import type { Point as ScreenPoint } from '@features/map/mapController.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import {
  nearestOnSegment,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import {
  OUTLINE_REACH_PX,
  useOverlayInteraction,
} from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMenuPlace } from '@features/map/menuPlace.js';
import { formatElevation } from '@features/routePlanner/model/formatHeight.js';
import { toEpochMs } from '@shared/dateUtils.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { formatDuration } from '@shared/durationFormatter.js';
import {
  cumulativeDistances,
  firstTrackTime,
  formatAzimuth,
} from '@shared/geoutils.js';
import { HALO_OPACITY, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { clamp } from '@shared/mathUtils.js';
import { canHover } from '@shared/platform.js';
import type { LatLon } from '@shared/types/common.js';
import { bearing } from '@turf/bearing';
import { distance } from '@turf/distance';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import Color from 'color';
import type {
  Feature,
  FeatureCollection,
  LineString,
  Point,
  Position,
} from 'geojson';
import type {
  CircleLayerSpecification,
  ExpressionSpecification,
  MapMouseEvent,
  Map as RawMap,
} from 'maplibre-gl';
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { FaStopwatch } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { canRingSnapTo } from '../enclosingPolygon.js';
import { useDrawnPart } from '../hooks/useDrawnPart.js';
import type { EditedPart } from '../hooks/useEditedParts.js';
import {
  dataViewerInsertVertex,
  dataViewerMoveVertex,
} from '../model/actions.js';
import { ownShape } from '../model/dataViewerFeatures.js';
import { TIMES } from '../trackChannels.js';
import { colorizedBeside } from '../trackReading.js';
import { resolveActiveTrack } from '../trackSelection.js';
import { setVertexDragPreview } from '../vertexDragPreview.js';
import { ownSnapLines } from '../vertexEditing.js';
import {
  type Handle,
  handleId,
  isBesideOwn,
  parseHandleId,
  VERTEX_HANDLES_SOURCE,
} from '../vertexHandle.js';
import { setVertexTooltipShown } from '../vertexTooltip.js';
import { shownVertexValues, VertexValues } from './VertexValues.js';

const SOURCE = VERTEX_HANDLES_SOURCE;

// While nothing is drawn, when the cursor is off.
const SKIP_NONE = { skip: () => false };

const HIT = `${SOURCE}/hit`;

/** Of the handles that only drag, a click being the drawing's. */
const HIT_THROUGH = `${SOURCE}/hit-through`;

const LINES = 'fm-vertex-lines';

/** A segment shorter than this on screen gets no midpoint: it couldn't be grabbed apart from its ends. */
const MIDPOINT_MIN_PX = 40;

/**
 * By touch and while drawing, the most vertices on screen that get handles;
 * beyond it none do, until zooming in, as a part of them would be patchy.
 */
const MAX_TOUCH_HANDLES = 100;

/** How near the deepest zoom counts as at it, a zoom step being a whole level. */
const MAX_ZOOM_SLACK = 0.5;

/** With a mouse, the vertex nearest the pointer within this reach gets a handle. */
const VERTEX_REACH_PX = 40;

/** Else the nearest point on a segment this near the pointer, to insert a vertex at. */
const SEGMENT_REACH_PX = 16;

const handleOpacity: ExpressionSpecification = [
  'case',
  ['==', ['get', 'kind'], 'm'],
  0.33,
  1,
];

const VERTEX_RADIUS = 7;

/** A finger's reach, the invisible circle a press starts a drag on. */
const HIT_RADIUS = 16;

/** The least of it left where the drawn line's last vertex has another by. */
const MIN_HIT_RADIUS = 4;

/** As far as halfway to the other vertex, `d` pixels off; one place shares it. */
const hitRadius = (d: number) =>
  d < 1 ? HIT_RADIUS : clamp(d / 2, MIN_HIT_RADIUS, HIT_RADIUS);

const pixelsBetween = (map: RawMap, a: Position, b: Position) =>
  map.project(a as [number, number]).dist(map.project(b as [number, number]));

const hitPaint: CircleLayerSpecification['paint'] = {
  'circle-radius': ['get', 'reach'],
  'circle-pitch-scale': 'viewport',
  'circle-opacity': 0,
};

const ABOVE = VERTEX_RADIUS + 4;

/** How many of the last vertices the next segment's figures keep off. */
const AVOIDED_VERTICES = 50;

type PlacedHandle = Handle & { at: Position };

type Tooltip = {
  at: Position;
  above: number;
  avoid?: ComponentProps<typeof MapTooltip>['avoid'];
  content: ReactNode;
};

const isOf = (handle: Handle | null, { index, part }: EditedPart) =>
  handle?.index === index && handle.part === part;

const isHandle = (
  handle: Handle | null,
  kind: Handle['kind'],
  part: EditedPart,
  vertex: number,
) => isOf(handle, part) && handle?.kind === kind && handle.vertex === vertex;

const lonLat = ({ lat, lon }: LatLon): Position => [lon, lat];

const midpoint = (a: Position, b: Position): Position => [
  (a[0]! + b[0]!) / 2,
  (a[1]! + b[1]!) / 2,
];

const segmentCount = ({ ring, vertices: { length } }: EditedPart) =>
  ring && length > 2 ? length : length - 1;

// Measured once per geometry, not on each pointer move; an edit replaces the
// array, never changes it in place.
const measured = new WeakMap<Position[], number[]>();

/** The distance of each vertex from the first, along the line. */
function distancesOf(vertices: Position[]): number[] {
  let distances = measured.get(vertices);

  if (!distances) {
    distances = cumulativeDistances(vertices);

    measured.set(vertices, distances);
  }

  return distances;
}

/** How far along its line a vertex is, the breaks between parts not counted. */
function distanceAlong(
  parts: EditedPart[],
  { index, part, vertex }: Omit<Handle, 'kind'>,
): number {
  let sum = 0;

  for (const { index: i, part: p, vertices } of parts) {
    if (i !== index) {
      continue;
    }

    if (p < part) {
      sum += distancesOf(vertices).at(-1) ?? 0;
    } else if (p === part) {
      sum += distancesOf(vertices)[vertex] ?? 0;
    }
  }

  return sum;
}

/**
 * The handle for a pointer at `point`: within grabbing distance a vertex; else
 * the line under the pointer, so a short segment offers its insert handle too;
 * else the vertex coming within reach. `screen` are the parts' vertices there.
 */
function nearestHandle(
  map: RawMap,
  parts: EditedPart[],
  screen: ScreenPoint[][],
  point: ScreenPoint,
  segmentReach: number,
): PlacedHandle | null {
  let vertex: PlacedHandle | null = null;

  let vertexD = VERTEX_REACH_PX;

  for (const [k, { index, part, vertices }] of parts.entries()) {
    for (const [i, { x, y }] of screen[k]!.entries()) {
      const d = Math.hypot(x - point.x, y - point.y);

      if (d < vertexD) {
        vertexD = d;

        vertex = { kind: 'v', index, part, vertex: i, at: vertices[i]! };
      }
    }
  }

  if (vertexD <= SEGMENT_REACH_PX) {
    return vertex;
  }

  let segment: (Handle & ScreenPoint) | null = null;

  let segmentD = segmentReach;

  for (const [k, part] of parts.entries()) {
    const points = screen[k]!;

    for (let i = 0; i < segmentCount(part); i++) {
      const { x, y, d } = nearestOnSegment(
        point,
        points[i]!,
        points[(i + 1) % points.length]!,
      );

      if (d < segmentD) {
        segmentD = d;

        segment = {
          kind: 'm',
          index: part.index,
          part: part.part,
          vertex: i,
          x,
          y,
        };
      }
    }
  }

  if (!segment) {
    return vertex;
  }

  const { x, y, ...handle } = segment;

  return { ...handle, at: map.unproject([x, y]).toArray() };
}

/**
 * The editing handles of the edited parts: vertices to drag, select and delete,
 * midpoints to drag or click a new vertex out of, and while a part is drawn the
 * preview of its next segment.
 */
export function VertexHandles({
  parts,
}: {
  parts: EditedPart[];
}): ReactElement | null {
  // It reads the live map as it renders, which the compiler would freeze.
  'use no memo';

  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const language = useAppSelector((state) => state.l10n.language);

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const [drag, setDrag] = useState<PlacedHandle | null>(null);

  const [hovered, setHovered] = useState<string | null>(null);

  // The view, which decides which segments are long enough for a midpoint.
  const [viewKey, setViewKey] = useState(0);

  useEffect(() => {
    if (!map) {
      return;
    }

    const bump = () => setViewKey((key) => key + 1);

    map.on('moveend', bump);

    return () => {
      map.off('moveend', bump);
    };
  }, [map]);

  const drawn = parts.find((part) => part.drawing);

  const isDrawing = drawn !== undefined;

  const drawsWithTool = useAppSelector(
    (state) =>
      state.trackViewer.holeFor !== null ||
      openDrawToolSelector(state) !== null,
  );

  // Then a segment is only dragged.
  const clickDraws = isDrawing || drawsWithTool;

  // With a mouse, handles come to the pointer; by touch, every vertex on screen
  // has one while there are few enough.
  const pointerMode = canHover();

  const [near, setNear] = useState<PlacedHandle | null>(null);

  // Its index may point elsewhere once vertices are added or removed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new geometry stales it
  useEffect(() => {
    setNear(null);
  }, [parts]);

  // Click-through while a mode owns the pointer, as the other overlays.
  const pointerOwned = useAppSelector(pointerOwnedSelector);

  // The vertices on screen, measured once per view rather than per pointer move.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `viewKey` is the view they are measured in
  const screen = useMemo(
    () =>
      map && pointerMode
        ? parts.map((part) =>
            part.vertices.map((v) => map.project(v as [number, number])),
          )
        : null,
    [parts, map, pointerMode, viewKey],
  );

  useEffect(() => {
    if (!map || !screen) {
      setNear(null);

      return;
    }

    const onMove = ({ point, originalEvent }: MapMouseEvent) => {
      // A drag keeps what it took; a pointer off the map has no handle.
      if (isMapDragging()) {
        return;
      }

      if (!isEventOnMap(originalEvent)) {
        setNear(null);

        return;
      }

      const next = nearestHandle(
        map,
        parts,
        screen,
        point,
        clickDraws ? OUTLINE_REACH_PX : SEGMENT_REACH_PX,
      );

      // The same vertex still renders nothing anew.
      setNear((prev) =>
        prev && next && prev.at === next.at && handleId(prev) === handleId(next)
          ? prev
          : next,
      );
    };

    const clear = () => {
      if (!isMapDragging()) {
        setNear(null);
      }
    };

    map.on('mousemove', onMove);

    map.on('mouseout', clear);

    map.on('movestart', clear);

    return () => {
      map.off('mousemove', onMove);

      map.off('mouseout', clear);

      map.off('movestart', clear);
    };
  }, [map, screen, parts, clickDraws]);

  const canSnapTo = ({ index, part }: EditedPart, at: LatLon) =>
    canRingSnapTo(features?.[index]?.geometry, part, at);

  const drawnPart = useDrawnPart();

  // The next segment follows the mouse while a part is drawn.
  const cursor = useSnappedCursor(
    drawn !== undefined,
    drawnPart?.snapRules ?? SKIP_NONE,
  );

  const { snapped } = cursor;

  // Apart from the handles, which change with the pointer: over every vertex.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `viewKey` is the view it is measured in
  const endReach = useMemo(() => {
    const vertices = parts.find((part) => part.drawing)?.vertices ?? [];

    const end = vertices.at(-1);

    return map && end
      ? vertices
          .slice(0, -1)
          .reduce(
            (reach, at) =>
              Math.min(reach, hitRadius(pixelsBetween(map, at, end))),
            HIT_RADIUS,
          )
      : HIT_RADIUS;
  }, [parts, map, viewKey]);

  // The part's vertices with a drag's applied: the dragged vertex where it is.
  const positionsOf = (part: EditedPart): Position[] =>
    drag?.kind === 'v' && isOf(drag, part)
      ? part.vertices.with(drag.vertex, drag.at)
      : part.vertices;

  // By touch: every vertex on screen has a handle while there are few enough to
  // grab, none beyond, and all at the deepest zoom, there being no closer look.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `viewKey` is the view they are counted in
  const showAll = useMemo(() => {
    if (pointerMode) {
      return false;
    }

    if (!map || map.getZoom() >= map.getMaxZoom() - MAX_ZOOM_SLACK) {
      return true;
    }

    const { clientWidth: w, clientHeight: h } = map.getContainer();

    let onScreen = 0;

    for (const part of parts) {
      for (const v of part.vertices) {
        const { x, y } = map.project(v as [number, number]);

        if (x >= 0 && y >= 0 && x <= w && y <= h) {
          onScreen++;
        }
      }
    }

    return onScreen <= MAX_TOUCH_HANDLES;
  }, [parts, map, viewKey, pointerMode]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `viewKey` is the view the midpoints are measured in
  const handles = useMemo((): FeatureCollection<Point> => {
    const features: Feature<Point>[] = [];

    for (const part of parts) {
      const { index, vertices, color, selectedVertex } = part;

      const last = vertices.length - 1;

      // A click on the last vertex ends the drawing, on another draws to it.
      const reachOf = (vertex: number) =>
        !part.drawing || part.ring || !map
          ? HIT_RADIUS
          : vertex === last
            ? endReach
            : hitRadius(pixelsBetween(map, vertices[vertex]!, vertices[last]!));

      const add = (kind: Handle['kind'], vertex: number, at: Position) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: at },
          properties: {
            id: handleId({ kind, index, part: part.part, vertex }),
            kind,
            color,
            reach: kind === 'v' ? reachOf(vertex) : HIT_RADIUS,
            selected: kind === 'v' && vertex === selectedVertex,
            // The last one's click ends the drawing; by touch, a midpoint's
            // inserts.
            through:
              kind === 'm'
                ? pointerMode && clickDraws
                : index === drawn?.index &&
                  !part.ring &&
                  !(part.drawing && vertex === last),
            // Under the dot of where a click snaps.
            hidden:
              kind === 'm' && isDrawing && pointerMode && !drag && snapped,
          },
        });
      };

      // With a mouse, the one handle that came to the pointer, or is dragged.
      const own = drag ?? (pointerMode ? near : null);

      for (const [i, at] of positionsOf(part).entries()) {
        if (
          showAll ||
          i === selectedVertex ||
          // Where the next segment starts.
          (part.drawing && i === vertices.length - 1) ||
          isHandle(own, 'v', part, i)
        ) {
          add('v', i, at);
        }
      }

      if (own?.kind === 'm' && isOf(own, part)) {
        add('m', own.vertex, own.at);
      }

      if (!showAll) {
        continue;
      }

      for (let i = 0; i < segmentCount(part); i++) {
        const j = (i + 1) % vertices.length;

        // Not where one is dragged out, nor beside a dragged vertex, whose
        // segments are moving.
        if (
          isHandle(drag, 'm', part, i) ||
          isHandle(drag, 'v', part, i) ||
          isHandle(drag, 'v', part, j)
        ) {
          continue;
        }

        if (map) {
          const a = map.project(vertices[i] as [number, number]);

          const b = map.project(vertices[j] as [number, number]);

          if (Math.hypot(a.x - b.x, a.y - b.y) < MIDPOINT_MIN_PX) {
            continue;
          }
        }

        add('m', i, midpoint(vertices[i]!, vertices[j]!));
      }
    }

    return { type: 'FeatureCollection', features };
  }, [
    parts,
    drag,
    map,
    viewKey,
    pointerMode,
    near,
    showAll,
    snapped,
    endReach,
    clickDraws,
  ]);

  const hoveredHandle = hovered ? parseHandleId(hovered) : null;

  // A click on a handle is the handle's, so it would draw no next segment,
  // but with Ctrl or Cmd.
  const previewAt =
    drag || (hovered && !cursor.through) ? undefined : cursor.at;

  // The open context menu's place, not the pointer's on its way there.
  const menuPlace = useMenuPlace();

  const { lon: previewLon, lat: previewLat } =
    (menuPlace === undefined ? previewAt : menuPlace) ?? {};

  const previewEnd = useMemo(
    (): Position | null =>
      previewLon === undefined || previewLat === undefined
        ? null
        : [previewLon, previewLat],
    [previewLon, previewLat],
  );

  // The segments a drag moves, dotted, and the drawn part's next segment.
  const lines = useMemo((): FeatureCollection<LineString> => {
    const features: Feature<LineString>[] = [];

    for (const part of parts) {
      const { vertices, ring } = part;

      const n = vertices.length;

      const style = {
        color: part.color,
        opacity: part.opacity,
        width: part.width,
      };

      if (drag && isOf(drag, part)) {
        const { kind, vertex, at } = drag;

        const next = vertices[(vertex + 1) % n]!;

        const coordinates =
          kind === 'm'
            ? [vertices[vertex]!, at, next]
            : [
                ...(vertex > 0 || ring ? [vertices.at(vertex - 1)!] : []),
                at,
                ...(vertex < n - 1 || ring ? [next] : []),
              ];

        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates },
          properties: { kind: 'drag', ...style },
        });
      }

      const last = vertices.at(-1);

      if (part.drawing && last && previewEnd && !window.preventMapClick) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              last,
              previewEnd,
              ...(ring && n > 1 ? [vertices[0]!] : []),
            ],
          },
          properties: {
            kind: 'preview',
            ...style,
            color: Color(part.color).lighten(0.75).hex(),
          },
        });
      }
    }

    return { type: 'FeatureCollection', features };
  }, [parts, drag, previewEnd]);

  const insertAfter = ({ index, part, vertex }: Handle, position: Position) => {
    dispatch(
      dataViewerInsertVertex({ index, part, vertex: vertex + 1, position }),
    );

    dispatch(drawingMeasure({}));
  };

  useFeatureDrag({
    layers: [HIT, HIT_THROUGH],
    enabled: parts.length > 0,
    skipSnap: (id, feature) => ownShape(parseHandleId(id).index)(feature),
    ownLines: (id) => {
      const { kind, index, part, vertex } = parseHandleId(id);

      const feature = features?.[index];

      return (
        feature && {
          // A single vertex would be the one beside it.
          lines: ownSnapLines(
            feature.geometry,
            part,
            kind === 'v' ? vertex - 1 : vertex,
            vertex + 1,
          ).filter((line) => line.length > 1),
          width: parts.find((part) => part.index === index)?.width ?? 0,
        }
      );
    },
    // A neighbour's corner may be where the next vertex of its own is.
    canSnapTo: (id, at) => {
      const handle = parseHandleId(id);

      const part = parts.find((part) => isOf(handle, part));

      return (
        !part || (canSnapTo(part, at) && !isBesideOwn(part, handle, lonLat(at)))
      );
    },
    onStart: () => {
      // One history entry for the whole gesture, written on the drop.
      setUrlUpdatingEnabled(false);
    },
    onMove: (id, at) => {
      const handle = parseHandleId(id);

      const position = lonLat(at);

      setDrag({ ...handle, at: position });

      const { kind, ...address } = handle;

      if (kind === 'v') {
        setVertexDragPreview({ ...address, position });
      }
    },
    onEnd: () => {
      setNear(null);

      // The pointer rests on the dropped handle, not hovered until it moves.
      cursor.clear();

      setUrlUpdatingEnabled(true);

      setVertexDragPreview(undefined);

      setDrag(null);
    },
    onDrop: (id, at) => {
      const handle = parseHandleId(id);

      const { kind, ...address } = handle;

      if (kind === 'v') {
        dispatch(dataViewerMoveVertex({ ...address, position: lonLat(at) }));

        dispatch(drawingMeasure({}));
      } else {
        insertAfter(handle, lonLat(at));
      }
    },
  });

  useOverlayInteraction({
    layers: [HIT],
    source: SOURCE,
    hoverable: !pointerOwned,
    clickable: !pointerOwned,
    onClick: (id) => {
      const handle = parseHandleId(id);

      const { kind, index, part, vertex } = handle;

      if (kind === 'v') {
        dispatch(selectFeature({ type: 'vertex', id: index, part, vertex }));
      } else if (!pointerMode) {
        // Under the pointer anywhere along the line, a click would insert on
        // every click; there only a drag does, as on the route line.
        const vertices = parts.find((p) => isOf(handle, p))?.vertices;

        if (vertices) {
          insertAfter(
            handle,
            midpoint(
              vertices[vertex]!,
              vertices[(vertex + 1) % vertices.length]!,
            ),
          );
        }
      }
    },
    onHover: setHovered,
  });

  // Under the pointer for the context menu only.
  useOverlayInteraction({
    layers: [HIT_THROUGH],
    source: SOURCE,
    hoverable: !pointerOwned,
    clickable: false,
  });

  // Distances, bearings and the vertex's own values: on a vertex under the
  // pointer or dragged, and on the next segment while it is drawn.
  const shown = drag?.kind === 'v' ? drag : hoveredHandle;

  const shownVertex = shown?.kind === 'v' ? shown : undefined;

  const vIndex = shownVertex?.index;

  const vPart = shownVertex?.part;

  const vVertex = shownVertex?.vertex;

  // Once per vertex, not per drag move: on a long track it reads every channel.
  const values = useMemo(
    () =>
      vIndex === undefined || vPart === undefined || vVertex === undefined
        ? []
        : shownVertexValues(features?.[vIndex], vPart, vVertex),
    [features, vIndex, vPart, vVertex],
  );

  // From the track's first recorded time to the vertex's.
  const elapsed = useMemo(() => {
    const time = toEpochMs(values.find(({ key }) => key === TIMES)?.original);

    const feature = vIndex === undefined ? undefined : features?.[vIndex];

    const start = feature && toEpochMs(firstTrackTime(feature));

    return time === undefined || start === undefined || time <= start
      ? undefined
      : (time - start) / 1000;
  }, [values, features, vIndex]);

  const masl = useMessages()?.general.masl;

  // The line whose profile is open.
  const chartedIndex = useAppSelector(({ elevationChart, trackViewer }) =>
    elevationChart.target?.type === 'track-viewer'
      ? resolveActiveTrack(
          trackViewer.trackGeojson,
          trackViewer.activeTrackIndex,
        )?.index
      : undefined,
  );

  const charted =
    chartedIndex !== undefined &&
    parts.some(({ index }) => index === chartedIndex);

  const profilePoints = useAppSelector((state) =>
    charted ? state.elevationChart.elevationProfilePoints : null,
  );

  const profileTarget = useAppSelector((state) =>
    charted ? state.elevationChart.target : null,
  );

  // What the open profile has at the vertex; a drag leaves it behind.
  const profilePoint = useMemo(() => {
    const at =
      vVertex === undefined
        ? undefined
        : parts.find(({ index, part }) => index === vIndex && part === vPart)
            ?.vertices[vVertex];

    return profilePoints &&
      !drag &&
      at &&
      vIndex !== undefined &&
      vIndex === chartedIndex &&
      vPart !== undefined &&
      vVertex !== undefined
      ? profilePointAtPlace(
          profilePoints,
          distanceAlong(parts, { index: vIndex, part: vPart, vertex: vVertex }),
          { lat: at[1]!, lon: at[0]! },
        )
      : undefined;
  }, [profilePoints, drag, vIndex, chartedIndex, vPart, vVertex, parts]);

  const colorized = useColorizedValue(
    profilePoint?.distance,
    profilePoints?.at(-1)?.distance ?? 0,
    profileTarget,
  );

  const tooltip = ((): Tooltip | null => {
    if (shownVertex) {
      const { vertex } = shownVertex;

      const part = parts.find((p) => isOf(shownVertex, p));

      const at = part && positionsOf(part)[vertex];

      // Gone, as the hovered vertex may be after a delete.
      if (at) {
        const from = part.ring ? undefined : part.vertices[vertex - 1];

        // Along the whole line with its profile open, else along the part.
        const before =
          shownVertex.index === chartedIndex
            ? distanceAlong(parts, { ...shownVertex, vertex: 0 })
            : 0;

        if (from || values.length || profilePoint) {
          return {
            at,
            above: ABOVE,
            content: (
              <>
                {from ? (
                  <Measurement
                    before={
                      before + (distancesOf(part.vertices)[vertex - 1] ?? 0)
                    }
                    from={from}
                    to={at}
                    language={language}
                  />
                ) : (
                  before > 0 && <div>↦ {formatDistance(before, language)}</div>
                )}

                {elapsed !== undefined && (
                  <div>
                    <FaStopwatch />{' '}
                    {formatDuration(elapsed, language, 'short', true)}
                  </div>
                )}

                <VertexValues
                  fields={values}
                  language={language}
                  bearing={map?.getBearing() ?? 0}
                />

                {profilePoint && profilePoints && (
                  <>
                    {/* A recording's vertex has its own among the values. */}
                    {Number.isFinite(profilePoint.ele) &&
                      !values.some(({ key }) => key === 'ele') && (
                        <div>
                          ▴ {formatElevation(profilePoint.ele, masl, language)}
                        </div>
                      )}

                    <ProfileSlope
                      point={profilePoint}
                      points={profilePoints}
                      colorized={colorizedBeside(colorized, values)}
                    />
                  </>
                )}
              </>
            ),
          };
        }
      }
    }

    const last = drawn?.vertices.at(-1);

    if (
      drawn &&
      !drawn.ring &&
      last &&
      previewEnd &&
      distance(last, previewEnd) > 0
    ) {
      return {
        at: midpoint(last, previewEnd),
        above: drawn.width / 2 + 2,
        avoid: {
          cursor: previewEnd,
          line: [...drawn.vertices.slice(-AVOIDED_VERTICES), previewEnd],
        },
        content: (
          <Measurement
            before={distancesOf(drawn.vertices).at(-1) ?? 0}
            from={last}
            to={previewEnd}
            language={language}
          />
        ),
      };
    }

    return null;
  })();

  const atVertex = profilePoint !== undefined && tooltip !== null;

  useEffect(() => {
    setVertexTooltipShown(atVertex);

    return () => setVertexTooltipShown(false);
  }, [atVertex]);

  if (parts.length === 0) {
    return null;
  }

  // Dotted: zero-length dashes, which only round caps draw.
  const dotWidth = Math.max(...parts.map((part) => part.width), 3);

  return (
    <>
      <Source id={LINES} type="geojson" data={lines}>
        <Layer
          id={`${LINES}/preview`}
          type="line"
          beforeId={SLOTS.points}
          filter={['==', ['get', 'kind'], 'preview']}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': ['get', 'color'],
            'line-opacity': ['get', 'opacity'],
            'line-width': ['get', 'width'],
          }}
        />

        <Layer
          id={`${LINES}/drag`}
          type="line"
          beforeId={SLOTS.points}
          filter={['==', ['get', 'kind'], 'drag']}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': ['get', 'color'],
            'line-opacity': ['get', 'opacity'],
            'line-width': dotWidth,
            'line-dasharray': lineDashArray(
              [0, dotWidth * 1.6],
              dotWidth,
              'round',
            ) ?? [0, 1.6],
          }}
        />
      </Source>

      <Source id={SOURCE} type="geojson" data={handles} promoteId="id">
        <Layer
          id={`${SOURCE}/selected`}
          type="circle"
          beforeId={SLOTS.points}
          filter={['get', 'selected']}
          paint={{
            'circle-radius': VERTEX_RADIUS + 3,
            // On screen, at any distance: they're grabbed, not ground sizes.
            'circle-pitch-scale': 'viewport',
            'circle-color': SELECTION_COLOR,
            'circle-opacity': HALO_OPACITY,
          }}
        />

        <Layer
          id={`${SOURCE}/handles`}
          type="circle"
          beforeId={SLOTS.points}
          filter={['!', ['get', 'hidden']]}
          paint={{
            'circle-radius': VERTEX_RADIUS,
            'circle-pitch-scale': 'viewport',
            'circle-color': ['get', 'color'],
            'circle-opacity': handleOpacity,
            'circle-stroke-color': 'rgba(255, 255, 255, 0.75)',
            'circle-stroke-width': 1,
            'circle-stroke-opacity': handleOpacity,
          }}
        />

        <Layer
          id={HIT}
          type="circle"
          beforeId={SLOTS.points}
          filter={['!', ['get', 'through']]}
          paint={hitPaint}
        />

        <Layer
          id={HIT_THROUGH}
          type="circle"
          beforeId={SLOTS.points}
          filter={['get', 'through']}
          paint={hitPaint}
        />
      </Source>

      {/* The menu has a dot of its own. */}
      {drawn && previewAt && cursor.snapped && menuPlace === undefined && (
        <SnapDot id="fm-snap-next" at={previewAt} color={drawn.color} />
      )}

      {tooltip && (
        <MapTooltip
          lat={tooltip.at[1]!}
          lon={tooltip.at[0]!}
          above={tooltip.above}
          avoid={tooltip.avoid}
        >
          {tooltip.content}
        </MapTooltip>
      )}
    </>
  );
}

/** The segment's length and azimuth, and the line's up to its end. */
function Measurement({
  before,
  from,
  to,
  language,
}: {
  /** The line's length up to `from`. */
  before: number;
  from: Position;
  to: Position;
  language: string;
}): ReactElement {
  const segment = distance(from, to, { units: 'meters' });

  return (
    <div>
      {before > 0 && (
        <>
          ↦ {formatDistance(before + segment, language)}
          <br />
        </>
      )}
      ↔ {formatDistance(segment, language)} · ∡{' '}
      {formatAzimuth(bearing(from, to), language)}
    </div>
  );
}
