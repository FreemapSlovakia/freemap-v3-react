import { selectFeature } from '@app/store/actions.js';
import { pointerOwnedSelector } from '@app/store/selectors.js';
import { setUrlUpdatingEnabled } from '@app/url/urlUpdating.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { isClickThrough } from '@features/map/clickThrough.js';
import type { Point as ScreenPoint } from '@features/map/mapController.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import {
  nearestOnSegment,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { useOverlayInteraction } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { cumulativeDistances, formatAzimuth } from '@shared/geoutils.js';
import { HALO_OPACITY, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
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
  ExpressionSpecification,
  MapMouseEvent,
  Map as RawMap,
} from 'maplibre-gl';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useDispatch } from 'react-redux';
import type { EditedPart } from '../hooks/useEditedParts.js';
import {
  dataViewerInsertVertex,
  dataViewerMoveVertex,
} from '../model/actions.js';
import { setVertexDragPreview } from '../vertexDragPreview.js';
import {
  type Handle,
  handleId,
  parseHandleId,
  VERTEX_HANDLES_SOURCE,
} from '../vertexHandle.js';
import { shownVertexValues, VertexValues } from './VertexValues.js';

const SOURCE = VERTEX_HANDLES_SOURCE;

const HIT = `${SOURCE}/hit`;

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

const hoverQuery = window.matchMedia('(hover: hover)');

const handleOpacity: ExpressionSpecification = [
  'case',
  ['==', ['get', 'kind'], 'm'],
  0.33,
  1,
];

const VERTEX_RADIUS = 7;

/** A finger's reach, the invisible circle a press starts a drag on. */
const HIT_RADIUS = 16;

const ABOVE = VERTEX_RADIUS + 4;

type PlacedHandle = Handle & { at: Position };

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

  let segmentD = SEGMENT_REACH_PX;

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

  const [cursor, setCursor] = useState<Position | null>(null);

  // Ctrl or Cmd is held, whose click draws on over a handle too.
  const [through, setThrough] = useState(false);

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

  // With a mouse, handles come to the pointer; while drawing, and by touch,
  // every vertex on screen has one while there are few enough.
  const pointerMode = hoverQuery.matches && !drawn;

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

      const next = nearestHandle(map, parts, screen, point);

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
  }, [map, screen, parts]);

  // The next segment follows the mouse while a part is drawn.
  useEffect(() => {
    if (!map || !drawn) {
      setCursor(null);

      return;
    }

    const onMove = ({ lngLat, originalEvent }: MapMouseEvent) => {
      setCursor(isEventOnMap(originalEvent) ? lngLat.toArray() : null);

      setThrough(isClickThrough(originalEvent));
    };

    const onOut = () => setCursor(null);

    const onKey = (e: KeyboardEvent) => setThrough(isClickThrough(e));

    map.on('mousemove', onMove);

    map.on('mouseout', onOut);

    window.addEventListener('keydown', onKey);

    window.addEventListener('keyup', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);

      window.removeEventListener('keyup', onKey);

      map.off('mousemove', onMove);

      map.off('mouseout', onOut);
    };
  }, [map, drawn]);

  // The part's vertices with a drag's applied: the dragged vertex where it is.
  const positionsOf = (part: EditedPart): Position[] =>
    drag?.kind === 'v' && isOf(drag, part)
      ? part.vertices.with(drag.vertex, drag.at)
      : part.vertices;

  // By touch and while drawing: every vertex on screen has a handle while
  // there are few enough to grab, none beyond, and all at the deepest zoom,
  // there being no closer look to take.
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

      const add = (kind: Handle['kind'], vertex: number, at: Position) => {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: at },
          properties: {
            id: handleId({ kind, index, part: part.part, vertex }),
            kind,
            color,
            selected: kind === 'v' && vertex === selectedVertex,
          },
        });
      };

      // With a mouse, the one handle that came to the pointer, or is dragged.
      const own = drag ?? (pointerMode ? near : null);

      for (const [i, at] of positionsOf(part).entries()) {
        if (showAll || i === selectedVertex || isHandle(own, 'v', part, i)) {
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
  }, [parts, drag, map, viewKey, pointerMode, near, showAll]);

  // A click on a handle is the handle's, so it would draw no next segment.
  const previewEnd = drag || (hovered && !through) ? null : cursor;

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
    layers: [HIT],
    enabled: parts.length > 0,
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
      setCursor(null);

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

  // Distances, bearings and the vertex's own values: on a vertex under the
  // pointer or dragged, and on the next segment while it is drawn.
  const shown =
    drag?.kind === 'v' ? drag : hovered ? parseHandleId(hovered) : null;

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

  const tooltip = ((): { at: Position; content: ReactNode } | null => {
    if (shownVertex) {
      const { vertex } = shownVertex;

      const part = parts.find((p) => isOf(shownVertex, p));

      const at = part && positionsOf(part)[vertex];

      // Gone, as the hovered vertex may be after a delete.
      if (at) {
        const from = part.ring ? undefined : part.vertices[vertex - 1];

        if (from || values.length) {
          return {
            at,
            content: (
              <>
                {from && (
                  <Measurement
                    before={
                      vertex > 1
                        ? distancesOf(part.vertices)[vertex - 1]
                        : undefined
                    }
                    from={from}
                    to={at}
                    language={language}
                  />
                )}

                <VertexValues
                  fields={values}
                  language={language}
                  bearing={map?.getBearing() ?? 0}
                />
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
        content: (
          <Measurement
            before={
              drawn.vertices.length > 1
                ? distancesOf(drawn.vertices).at(-1)
                : undefined
            }
            from={last}
            to={previewEnd}
            language={language}
          />
        ),
      };
    }

    return null;
  })();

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
          paint={{
            'circle-radius': HIT_RADIUS,
            'circle-pitch-scale': 'viewport',
            'circle-opacity': 0,
          }}
        />
      </Source>

      {tooltip && (
        <MapTooltip lat={tooltip.at[1]!} lon={tooltip.at[0]!} above={ABOVE}>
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
  /** The line's length up to `from`; unset where the segment is its first. */
  before: number | undefined;
  from: Position;
  to: Position;
  language: string;
}): ReactElement {
  const segment = distance(from, to, { units: 'meters' });

  return (
    <div>
      {before !== undefined && (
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
