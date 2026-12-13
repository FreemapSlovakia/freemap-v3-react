import { selectFeature } from '@app/store/actions.js';
import { pointerOwnedSelector } from '@app/store/selectors.js';
import { setUrlUpdatingEnabled } from '@app/url/urlUpdating.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import {
  type DragAt,
  useFeatureDrag,
} from '@features/map/maplibre/overlays/featureDrag.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { useOverlayInteraction } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { formatAzimuth } from '@shared/geoutils.js';
import { HALO_OPACITY, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { bearing } from '@turf/bearing';
import { distance } from '@turf/distance';
import { bearingToAzimuth } from '@turf/helpers';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import Color from 'color';
import type {
  Feature,
  FeatureCollection,
  LineString,
  Point,
  Position,
} from 'geojson';
import type { MapMouseEvent } from 'maplibre-gl';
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
import { shownVertexValues, VertexValues } from './VertexValues.js';

const SOURCE = 'fm-vertex-handles';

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

/** The handle nearest the pointer: a vertex, or the point on a segment after vertex `i`. */
type Near = {
  kind: HandleKind;
  index: number;
  part: number;
  i: number;
  at: Position;
};

const VERTEX_RADIUS = 7;

/** A finger's reach, the invisible circle a press starts a drag on. */
const HIT_RADIUS = 16;

const ABOVE = VERTEX_RADIUS + 4;

type HandleKind = 'v' | 'm';

/** A handle's id: kind, feature, part and vertex (a midpoint's is the vertex it follows). */
const handleId = (kind: HandleKind, index: number, part: number, i: number) =>
  `${kind}:${index}:${part}:${i}`;

function parseId(id: string) {
  const [kind, index, part, i] = id.split(':');

  return {
    kind: kind as HandleKind,
    index: Number(index),
    part: Number(part),
    i: Number(i),
  };
}

type Drag = ReturnType<typeof parseId> & { at: DragAt };

const lonLat = ({ lat, lon }: DragAt): Position => [lon, lat];

const midpoint = (a: Position, b: Position): Position => [
  (a[0]! + b[0]!) / 2,
  (a[1]! + b[1]!) / 2,
];

/** Each vertex's distance from the one before, its sum along the line, and its azimuth. */
function measure(vertices: Position[]) {
  const result = [{ segDist: 0, cumDist: 0, azimuth: 0 }];

  for (let i = 1; i < vertices.length; i++) {
    const prev = vertices[i - 1]!;

    const p = vertices[i]!;

    const segDist = distance(prev, p, { units: 'meters' });

    result.push({
      segDist,
      cumDist: result[i - 1]!.cumDist + segDist,
      azimuth: bearingToAzimuth(bearing(prev, p)),
    });
  }

  return result;
}

/**
 * The editing handles of the edited parts, as `VertexHandles` in Leaflet:
 * vertices to drag, select and delete, midpoints to drag or click a new vertex
 * out of, and while a part is drawn the preview of its next segment. Drawn by
 * the map, so a long track's thousands of vertices cost nothing as handles; a
 * midpoint only where its segment is long enough on screen to grab.
 */
export function MaplibreVertexHandles({
  parts,
}: {
  parts: EditedPart[];
}): ReactElement | null {
  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  const language = useAppSelector((state) => state.l10n.language);

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const [drag, setDrag] = useState<Drag | null>(null);

  const [hovered, setHovered] = useState<string | null>(null);

  const [cursor, setCursor] = useState<DragAt | null>(null);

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

  const [near, setNear] = useState<Near | null>(null);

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

      // The nearest vertex within reach, and how far.
      let vertex: Near | null = null;

      let vertexD = VERTEX_REACH_PX;

      for (const [k, part] of parts.entries()) {
        for (const [i, at] of screen[k]!.entries()) {
          const d = Math.hypot(at.x - point.x, at.y - point.y);

          if (d < vertexD) {
            vertexD = d;

            vertex = {
              kind: 'v',
              index: part.index,
              part: part.part,
              i,
              at: part.vertices[i]!,
            };
          }
        }
      }

      // Within grabbing distance a vertex wins; else the line under the
      // pointer, so a short segment offers its insert handle too; else the
      // vertex coming within reach.
      let best: Near | null = vertexD <= SEGMENT_REACH_PX ? vertex : null;

      let bestD = SEGMENT_REACH_PX;

      if (!best) {
        for (const [k, part] of parts.entries()) {
          const pts = screen[k]!;

          const n = pts.length;

          for (let i = 0; i < (part.ring && n > 2 ? n : n - 1); i++) {
            const a = pts[i]!;

            const b = pts[(i + 1) % n]!;

            const dx = b.x - a.x;

            const dy = b.y - a.y;

            const len = dx * dx + dy * dy;

            const t =
              len === 0
                ? 0
                : Math.max(
                    0,
                    Math.min(
                      1,
                      ((point.x - a.x) * dx + (point.y - a.y) * dy) / len,
                    ),
                  );

            const x = a.x + t * dx;

            const y = a.y + t * dy;

            const d = Math.hypot(point.x - x, point.y - y);

            if (d < bestD) {
              bestD = d;

              const { lat, lng } = map.unproject([x, y]);

              best = {
                kind: 'm',
                index: part.index,
                part: part.part,
                i,
                at: [lng, lat],
              };
            }
          }
        }
      }

      setNear(best ?? vertex);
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

    const onMove = ({ lngLat, originalEvent }: MapMouseEvent) =>
      setCursor(
        isEventOnMap(originalEvent)
          ? { lat: lngLat.lat, lon: lngLat.lng }
          : null,
      );

    const onOut = () => setCursor(null);

    map.on('mousemove', onMove);

    map.on('mouseout', onOut);

    return () => {
      map.off('mousemove', onMove);

      map.off('mouseout', onOut);
    };
  }, [map, drawn]);

  // The part's vertices with a drag's applied: the dragged vertex where it is.
  const positionsOf = (part: EditedPart): Position[] =>
    drag?.kind === 'v' && drag.index === part.index && drag.part === part.part
      ? part.vertices.with(drag.i, lonLat(drag.at))
      : part.vertices;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `viewKey` is the view the midpoints are measured in
  const handles = useMemo((): FeatureCollection<Point> => {
    const features: Feature<Point>[] = [];

    // By touch and while drawing: every vertex on screen has a handle while
    // there are few enough to grab, none beyond, and all at the deepest zoom,
    // there being no closer look to take.
    let showAll = !map || map.getZoom() >= map.getMaxZoom() - MAX_ZOOM_SLACK;

    if (!showAll && map && !pointerMode) {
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

      showAll = onScreen <= MAX_TOUCH_HANDLES;
    }

    for (const part of parts) {
      const { index, vertices, ring, color } = part;

      const n = vertices.length;

      const positions = positionsOf(part);

      const mine = (h: { index: number; part: number } | null) =>
        h !== null && h.index === index && h.part === part.part;

      if (pointerMode) {
        for (const [i, position] of positions.entries()) {
          if (
            i === part.selectedVertex ||
            (drag?.kind === 'v' && mine(drag) && drag.i === i) ||
            (!drag && near?.kind === 'v' && mine(near) && near.i === i)
          ) {
            features.push({
              type: 'Feature',
              geometry: { type: 'Point', coordinates: position },
              properties: {
                id: handleId('v', index, part.part, i),
                kind: 'v',
                color,
                selected: part.selectedVertex === i,
              },
            });
          }
        }

        const mid =
          drag?.kind === 'm' && mine(drag)
            ? { i: drag.i, at: lonLat(drag.at) }
            : !drag && near?.kind === 'm' && mine(near)
              ? near
              : undefined;

        if (mid) {
          features.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: mid.at },
            properties: {
              id: handleId('m', index, part.part, mid.i),
              kind: 'm',
              color,
              selected: false,
            },
          });
        }

        continue;
      }

      for (const [i, position] of positions.entries()) {
        const kept =
          i === part.selectedVertex ||
          (drag?.kind === 'v' &&
            drag.index === index &&
            drag.part === part.part &&
            drag.i === i);

        if (!kept && !showAll) {
          continue;
        }

        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: position },
          properties: {
            id: handleId('v', index, part.part, i),
            kind: 'v',
            color,
            selected: part.selectedVertex === i,
          },
        });
      }

      for (let i = 0; i < (ring && n > 2 ? n : n - 1); i++) {
        const j = (i + 1) % n;

        const draggedMid =
          drag?.kind === 'm' &&
          drag.index === index &&
          drag.part === part.part &&
          drag.i === i;

        // Not beside a dragged vertex, whose segments are moving.
        const besideDragged =
          drag?.kind === 'v' &&
          drag.index === index &&
          drag.part === part.part &&
          (drag.i === i || drag.i === j);

        if (besideDragged || (!draggedMid && !showAll)) {
          continue;
        }

        if (!draggedMid && map) {
          const a = map.project(vertices[i] as [number, number]);

          const b = map.project(vertices[j] as [number, number]);

          if (Math.hypot(a.x - b.x, a.y - b.y) < MIDPOINT_MIN_PX) {
            continue;
          }
        }

        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: draggedMid
              ? lonLat(drag.at)
              : midpoint(vertices[i]!, vertices[j]!),
          },
          properties: {
            id: handleId('m', index, part.part, i),
            kind: 'm',
            color,
            selected: false,
          },
        });
      }
    }

    return { type: 'FeatureCollection', features };
  }, [parts, drag, map, viewKey, pointerMode, near]);

  // The segments a drag moves, dotted, and the drawn part's next segment.
  const lines = useMemo((): FeatureCollection<LineString> => {
    const features: Feature<LineString>[] = [];

    for (const part of parts) {
      const { index, vertices, ring } = part;

      const n = vertices.length;

      const style = {
        color: part.color,
        opacity: part.opacity,
        width: part.width,
      };

      if (drag && drag.index === index && drag.part === part.part) {
        const at = lonLat(drag.at);

        const coordinates =
          drag.kind === 'm'
            ? [vertices[drag.i]!, at, vertices[(drag.i + 1) % n]!]
            : [
                ...(drag.i > 0 || ring ? [vertices.at(drag.i - 1)!] : []),
                at,
                ...(drag.i < n - 1 || ring
                  ? [vertices[(drag.i + 1) % n]!]
                  : []),
              ];

        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates },
          properties: { kind: 'drag', ...style },
        });
      }

      const last = vertices.at(-1);

      if (part.drawing && last && cursor && !window.preventMapClick) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              last,
              lonLat(cursor),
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
  }, [parts, drag, cursor]);

  const address = (index: number, part: number, vertex: number) => ({
    index,
    part,
    vertex,
  });

  const insertAt = (
    index: number,
    part: number,
    after: number,
    at: Position,
  ) => {
    dispatch(
      dataViewerInsertVertex({
        ...address(index, part, after + 1),
        position: at,
      }),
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
      const handle = parseId(id);

      setDrag({ ...handle, at });

      if (handle.kind === 'v') {
        setVertexDragPreview({
          ...address(handle.index, handle.part, handle.i),
          position: lonLat(at),
        });
      }
    },
    onDrop: (id, at) => {
      setNear(null);

      const { kind, index, part, i } = parseId(id);

      setUrlUpdatingEnabled(true);

      setVertexDragPreview(undefined);

      setDrag(null);

      if (kind === 'v') {
        dispatch(
          dataViewerMoveVertex({
            ...address(index, part, i),
            position: lonLat(at),
          }),
        );

        dispatch(drawingMeasure({}));
      } else {
        insertAt(index, part, i, lonLat(at));
      }
    },
    onCancel: () => {
      setNear(null);

      setUrlUpdatingEnabled(true);

      setVertexDragPreview(undefined);

      setDrag(null);
    },
  });

  useOverlayInteraction({
    layers: [HIT],
    source: SOURCE,
    hoverable: !pointerOwned,
    clickable: !pointerOwned,
    onClick: (id) => {
      const { kind, index, part, i } = parseId(id);

      if (kind === 'v') {
        dispatch(selectFeature({ type: 'vertex', id: index, part, vertex: i }));
      } else if (!pointerMode) {
        // Under the pointer anywhere along the line, a click would insert on
        // every click; there only a drag does, as on the route line.
        const vertices = parts.find(
          (p) => p.index === index && p.part === part,
        )?.vertices;

        // The pointer's point on the segment, or its midpoint.
        const at =
          near?.kind === 'm' &&
          near.index === index &&
          near.part === part &&
          near.i === i
            ? near.at
            : vertices &&
              midpoint(vertices[i]!, vertices[(i + 1) % vertices.length]!);

        if (at) {
          insertAt(index, part, i, at);
        }
      }
    },
    onHover: setHovered,
  });

  // Distances, bearings and the vertex's own values: on a vertex under the
  // pointer or dragged, and on the next segment while it is drawn.
  const shown = drag?.kind === 'v' ? drag : hovered ? parseId(hovered) : null;

  const shownVertex = shown?.kind === 'v' ? shown : undefined;

  const vIndex = shownVertex?.index;

  const vPart = shownVertex?.part;

  const vI = shownVertex?.i;

  // Once per vertex, not per drag move: on a long track it reads every channel.
  const values = useMemo(
    () =>
      vIndex === undefined || vPart === undefined || vI === undefined
        ? []
        : shownVertexValues(features?.[vIndex], vPart, vI),
    [features, vIndex, vPart, vI],
  );

  const tooltip = ((): { at: Position; content: ReactNode } | null => {
    if (shown?.kind === 'v') {
      const part = parts.find(
        (p) => p.index === shown.index && p.part === shown.part,
      );

      const positions = part && positionsOf(part);

      // Gone, as the hovered vertex may be after a delete.
      if (part && positions && shown.i < positions.length) {
        const m =
          shown.i > 0 && !part.ring
            ? measure(positions.slice(0, shown.i + 1)).at(-1)!
            : undefined;

        if (m || values.length) {
          return {
            at: positions[shown.i]!,
            content: (
              <>
                {m && (
                  <Measurement
                    sum={shown.i > 1 ? m.cumDist : undefined}
                    segment={m.segDist}
                    azimuth={m.azimuth}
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

    if (drawn && !drawn.ring && last && cursor && !drag) {
      const to = lonLat(cursor);

      const segment = distance(last, to, { units: 'meters' });

      if (segment > 0) {
        return {
          at: midpoint(last, to),
          content: (
            <Measurement
              sum={
                drawn.vertices.length > 1
                  ? measure(drawn.vertices).at(-1)!.cumDist + segment
                  : undefined
              }
              segment={segment}
              azimuth={bearingToAzimuth(bearing(last, to))}
              language={language}
            />
          ),
        };
      }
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
            'circle-opacity': ['case', ['==', ['get', 'kind'], 'm'], 0.33, 1],
            'circle-stroke-color': 'rgba(255, 255, 255, 0.75)',
            'circle-stroke-width': 1,
            'circle-stroke-opacity': [
              'case',
              ['==', ['get', 'kind'], 'm'],
              0.33,
              1,
            ],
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

function Measurement({
  sum,
  segment,
  azimuth,
  language,
}: {
  sum: number | undefined;
  segment: number;
  azimuth: number;
  language: string;
}): ReactElement {
  return (
    <div>
      {sum !== undefined && (
        <>
          ↦ {formatDistance(sum, language)}
          <br />
        </>
      )}
      ↔ {formatDistance(segment, language)} · ∡{' '}
      {formatAzimuth(azimuth, language)}
    </div>
  );
}
