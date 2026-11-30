import { selectFeature } from '@app/store/actions.js';
import { setUrlUpdatingEnabled } from '@app/url/urlUpdating.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { joinColorAlpha } from '@shared/colorAlpha.js';
import { COLORS } from '@shared/colors.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { formatAzimuth } from '@shared/geoutils.js';
import { HALO_OPACITY, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { bearing } from '@turf/bearing';
import { distance } from '@turf/distance';
import { bearingToAzimuth } from '@turf/helpers';
import Color from 'color';
import type { Position } from 'geojson';
import {
  type Direction,
  DomEvent,
  divIcon,
  type LatLngBounds,
  type LatLngLiteral,
  type LeafletMouseEvent,
  type PathOptions,
  type PointExpression,
} from 'leaflet';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Marker,
  Polyline,
  Tooltip,
  useMap,
  useMapEvent,
  useMapEvents,
} from 'react-leaflet';
import { useDispatch } from 'react-redux';
import {
  dataViewerInsertVertex,
  dataViewerMoveVertex,
} from '../model/actions.js';
import { setVertexDragPreview } from '../vertexDragPreview.js';
import classes from './VertexHandles.module.css';

const circularIcon = divIcon({
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  tooltipAnchor: [10, 0],
  html: `<div class="${classes.circularMarkerIcon}" style="background-color: var(--color-normal, ${COLORS.normal})"></div>`,
});

// The selected vertex keeps the line's color and wears the ring instead, as
// every other selected feature does.
const selectedCircularIcon = divIcon({
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  tooltipAnchor: [10, 0],
  html: `<div class="${classes.circularMarkerIcon}" style="background-color: var(--color-normal, ${COLORS.normal}); box-shadow: 0 0 0 3px ${joinColorAlpha(SELECTION_COLOR, HALO_OPACITY)}"></div>`,
});

// Each handle is a DOM marker, so a many-vertex line would mount thousands of
// them. Only handles within the (padded) viewport render, padded so a pan shows
// them before its moveend.
const HANDLE_BOUNDS_PADDING = 0.5;

// Above this many vertices in view the midpoint "insert" handles go.
const MIDPOINT_VIEWPORT_LIMIT = 60;

// At most this many vertex handles, those nearest the map's center.
const VERTEX_HANDLE_LIMIT = 250;

// Above this many vertices in view none get handles: they'd pile up
// ungrabbable, and picking the nearest would sort them all on every pan.
const VERTEX_VIEWPORT_LIMIT = 2000;

// Widens both limits while their handles are shown, so a small pan doesn't
// flicker them.
const HANDLE_HYSTERESIS = 1.3;

const toLatLng = ([lon, lat]: Position): LatLngLiteral => ({
  lat: lat!,
  lng: lon!,
});

const lonLat = ({ lat, lng }: LatLngLiteral): Position => [lng, lat];

// see https://github.com/FreemapSlovakia/freemap-v3-react/issues/168
function handleDragStart() {
  window.preventMapClick = true;
}

function handleDragEnd() {
  window.setTimeout(() => {
    window.preventMapClick = false;
  });
}

type Props = {
  index: number;
  part: number;
  /** The part's vertices, a ring's listed open. */
  vertices: Position[];
  ring: boolean;
  /** The line's own stroke, for the handles and the drawing preview. */
  color: string;
  previewStyle: PathOptions & { weight: number };
  selectedVertex: number | undefined;
  /** Whether map clicks append to this part. */
  drawing: boolean;
};

/**
 * The editing handles of one part of a feature — its vertices to drag, select
 * and delete, and the midpoints to drag a new vertex out of — and, while it is
 * being drawn, the preview of the next segment.
 */
export function VertexHandles({
  index,
  part,
  vertices,
  ring,
  color,
  previewStyle,
  selectedVertex,
  drawing,
}: Props): ReactElement {
  // Distances and bearings on the handles: a line's, not a ring's.
  const measure = !ring;

  const dispatch = useDispatch();

  const map = useMap();

  const language = useAppSelector((state) => state.l10n.language);

  useEffect(() => {
    document.documentElement.style.setProperty('--color-normal', color);
  }, [color]);

  // The marker being dragged is exempt from culling, so it can't unmount before
  // its dragend — which would strand the URL-suspend and click-guard flags.
  const [dragging, setDragging] = useState<number | undefined>();

  // Where the dragged vertex is; the store gets it on dragend only, as each
  // move re-renders the whole feature, too slow on a long track.
  const [dragAt, setDragAt] = useState<LatLngLiteral | undefined>();

  // A midpoint dragged out: the vertex lands where it is let go.
  const [midDrag, setMidDrag] = useState<
    { after: number; at: LatLngLiteral } | undefined
  >();

  useEffect(() => {
    if (dragging !== undefined && dragging >= vertices.length) {
      setDragging(undefined);

      setDragAt(undefined);
    }
  }, [dragging, vertices.length]);

  // Either drag, cut off before its dragend (the handles unmounting under it),
  // still gives the URL and map clicks back.
  // TODO a cut-off vertex drag drops its move rather than committing `dragAt`;
  // a selection change mid-drag remounts the marker (its key) and strands it.
  const anyDrag = dragging !== undefined || midDrag !== undefined;

  useEffect(() => {
    if (!anyDrag) {
      return;
    }

    return () => {
      setUrlUpdatingEnabled(true);

      handleDragEnd();
    };
  }, [anyDrag]);

  // The info panels follow the drag through this, not through the store.
  useEffect(() => {
    if (dragging !== undefined && dragAt) {
      setVertexDragPreview({
        index,
        part,
        vertex: dragging,
        position: lonLat(dragAt),
      });
    }
  }, [dragging, dragAt, index, part]);

  useEffect(() => {
    if (dragging === undefined) {
      return;
    }

    return () => {
      setVertexDragPreview(undefined);
    };
  }, [dragging]);

  const meta = useMemo(() => {
    if (!measure) {
      return [];
    }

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
  }, [vertices, measure]);

  const [bounds, setBounds] = useState<LatLngBounds>(() => map.getBounds());

  useMapEvents({
    moveend() {
      setBounds(map.getBounds());
    },
    zoomend() {
      setBounds(map.getBounds());
    },
    resize() {
      setBounds(map.getBounds());
    },
  });

  const midpointsRef = useRef(true);

  const verticesRef = useRef(true);

  const midDragAfter = midDrag?.after;

  // Apart from `shown`, so a selection or a drag doesn't redo the sort.
  const { inBounds, nearest, withMidpoints, withVertices } = useMemo(() => {
    const padded = bounds.pad(HANDLE_BOUNDS_PADDING);

    const inBounds = vertices.map((p) => padded.contains(toLatLng(p)));

    const candidates = vertices.flatMap((_, i) => (inBounds[i] ? [i] : []));

    const withMidpoints =
      candidates.length <=
      (midpointsRef.current
        ? MIDPOINT_VIEWPORT_LIMIT * HANDLE_HYSTERESIS
        : MIDPOINT_VIEWPORT_LIMIT);

    const withVertices =
      candidates.length <=
      (verticesRef.current
        ? VERTEX_VIEWPORT_LIMIT * HANDLE_HYSTERESIS
        : VERTEX_VIEWPORT_LIMIT);

    let nearest = new Set(candidates);

    if (!withVertices) {
      nearest = new Set();
    } else if (candidates.length > VERTEX_HANDLE_LIMIT) {
      const { lat, lng } = bounds.getCenter();

      const cos = Math.cos((lat * Math.PI) / 180);

      // TODO wrong across the antimeridian (lng not normalized).
      const dist2 = (i: number) => {
        const [lon, la] = vertices[i]!;

        return ((lon! - lng) * cos) ** 2 + (la! - lat) ** 2;
      };

      nearest = new Set(
        candidates
          .map((i) => [i, dist2(i)] as const)
          .toSorted((a, b) => a[1] - b[1])
          .slice(0, VERTEX_HANDLE_LIMIT)
          .map(([i]) => i),
      );
    }

    return { inBounds, nearest, withMidpoints, withVertices };
  }, [bounds, vertices]);

  const shown = useMemo(
    () => ({
      vertices: vertices.flatMap((_, i) =>
        i === selectedVertex || i === dragging || nearest.has(i) ? [i] : [],
      ),
      // A midpoint follows the vertex it comes after; a ring has one more.
      // The one being dragged stays regardless, as a dragged vertex does; the
      // dragged vertex's own two go, as their segments are moving.
      midpoints: vertices.flatMap((_, i) =>
        i === midDragAfter ||
        (withMidpoints &&
          i !== dragging &&
          (i + 1) % vertices.length !== dragging &&
          (i < vertices.length - 1 || (ring && vertices.length > 2)) &&
          (inBounds[i] || inBounds[(i + 1) % vertices.length]))
          ? [i]
          : [],
      ),
    }),
    [
      vertices,
      inBounds,
      nearest,
      withMidpoints,
      ring,
      selectedVertex,
      dragging,
      midDragAfter,
    ],
  );

  useEffect(() => {
    midpointsRef.current = withMidpoints;

    verticesRef.current = withVertices;
  }, [withMidpoints, withVertices]);

  const [cursor, setCursor] = useState<LatLngLiteral | undefined>();

  const [touching, setTouching] = useState(false);

  useMapEvent('mousemove', ({ latlng, originalEvent }: LeafletMouseEvent) => {
    if (drawing && !touching) {
      setCursor(isEventOnMap(originalEvent) ? latlng : undefined);
    }
  });

  useMapEvent('mouseout', () => {
    setCursor(undefined);
  });

  useEffect(() => {
    if (!drawing) {
      setCursor(undefined);

      return;
    }

    const container = map.getContainer();

    const start = () => setTouching(true);

    const end = () => setTouching(false);

    DomEvent.on(container, 'touchstart', start);

    DomEvent.on(container, 'touchend', end);

    return () => {
      DomEvent.off(container, 'touchstart', start);

      DomEvent.off(container, 'touchend', end);
    };
  }, [map, drawing]);

  const last = vertices.at(-1);

  const preview =
    drawing && last && cursor && !touching && !window.preventMapClick
      ? [
          toLatLng(last),
          cursor,
          ...(ring && vertices.length > 1 ? [toLatLng(vertices[0]!)] : []),
        ]
      : undefined;

  let measurementText: ReactNode = null;

  let tooltipDirection: Direction = 'auto';

  let tooltipPosition: PointExpression = [0, 0];

  if (!ring && measure && preview?.length === 2) {
    const a = lonLat(preview[0]!);

    const b = lonLat(preview[1]!);

    const azimuth = bearingToAzimuth(bearing(a, b));

    tooltipDirection =
      azimuth < 70
        ? 'left'
        : azimuth < 90
          ? 'bottom'
          : azimuth < 125
            ? 'top'
            : azimuth < 170
              ? 'left'
              : azimuth < 240
                ? 'right'
                : azimuth < 270
                  ? 'top'
                  : azimuth < 290
                    ? 'bottom'
                    : 'right';

    const dist = distance(a, b, { units: 'meters' });

    const sum = (meta.at(-1)?.cumDist ?? 0) + dist;

    measurementText =
      dist > 0 ? (
        <span>
          {vertices.length > 1 && (
            <>
              ∑ {formatDistance(sum, language)}
              <br />
            </>
          )}
          ↔ {formatDistance(dist, language)}
          <br />∡ {formatAzimuth(azimuth, language)}
        </span>
      ) : null;

    tooltipPosition = [(a[1]! + b[1]!) / 2, (a[0]! + b[0]!) / 2];
  }

  const address = (vertex: number) => ({ index, part, vertex });

  const moveTo = (vertex: number, at: LatLngLiteral) => {
    dispatch(
      dataViewerMoveVertex({ ...address(vertex), position: lonLat(at) }),
    );

    dispatch(drawingMeasure({}));
  };

  /** A new vertex after `vertex`, from the midpoint it was pulled out of. */
  const insertAfter = (vertex: number, at: LatLngLiteral) => {
    dispatch(
      dataViewerInsertVertex({ ...address(vertex + 1), position: lonLat(at) }),
    );

    dispatch(drawingMeasure({}));
  };

  const midpointOf = (i: number) => {
    const a = vertices[i]!;

    const b = vertices[(i + 1) % vertices.length]!;

    return { lat: (a[1]! + b[1]!) / 2, lng: (a[0]! + b[0]!) / 2 };
  };

  // Dotted: zero-length dashes, which only round caps draw. Thin lines would
  // give faint dots.
  const dotWeight = Math.max(previewStyle.weight, 3);

  const dragPreviewStyle = {
    ...previewStyle,
    color,
    weight: dotWeight,
    lineCap: 'round' as const,
    dashArray: `0 ${dotWeight * 1.6}`,
  };

  return (
    <>
      {preview && (
        <Polyline
          pathOptions={{
            ...previewStyle,
            color: Color(color).lighten(0.75).hex(),
          }}
          interactive={false}
          positions={preview}
        >
          {measurementText && (
            <Tooltip
              key={tooltipDirection}
              permanent
              className="compact"
              direction={tooltipDirection}
              position={tooltipPosition}
            >
              {measurementText}
            </Tooltip>
          )}
        </Polyline>
      )}

      {midDrag && (
        <Polyline
          pathOptions={dragPreviewStyle}
          interactive={false}
          positions={[
            toLatLng(vertices[midDrag.after]!),
            midDrag.at,
            toLatLng(vertices[(midDrag.after + 1) % vertices.length]!),
          ]}
        />
      )}

      {dragging !== undefined && dragAt && (
        <Polyline
          pathOptions={dragPreviewStyle}
          interactive={false}
          positions={[
            ...(dragging > 0 || ring
              ? [toLatLng(vertices.at(dragging - 1)!)]
              : []),
            dragAt,
            ...(dragging < vertices.length - 1 || ring
              ? [toLatLng(vertices[(dragging + 1) % vertices.length]!)]
              : []),
          ]}
        />
      )}

      {shown.midpoints.map((i) => (
        <Marker
          key={`m${i}-${vertices.length}`}
          draggable
          // Else each re-render during the drag snaps it back to the midpoint.
          position={midDrag?.after === i ? midDrag.at : midpointOf(i)}
          icon={circularIcon}
          opacity={0.33}
          eventHandlers={{
            dragstart(e) {
              setUrlUpdatingEnabled(false);

              setMidDrag({ after: i, at: e.target.getLatLng() });

              handleDragStart();
            },
            drag(e) {
              setMidDrag({ after: i, at: e.target.getLatLng() });
            },
            dragend(e) {
              setUrlUpdatingEnabled(true);

              setMidDrag(undefined);

              insertAfter(i, e.target.getLatLng());

              handleDragEnd();
            },
            click(e) {
              insertAfter(i, e.target.getLatLng());
            },
          }}
        />
      ))}

      {shown.vertices.map((i) => {
        // None for a ring.
        let m = meta[i];

        if (m && i > 0 && dragging === i && dragAt) {
          const prev = vertices[i - 1]!;

          const at = lonLat(dragAt);

          const segDist = distance(prev, at, { units: 'meters' });

          m = {
            segDist,
            cumDist: meta[i - 1]!.cumDist + segDist,
            azimuth: bearingToAzimuth(bearing(prev, at)),
          };
        }

        return (
          <Marker
            draggable
            // Else each re-render during the drag snaps it back.
            position={
              dragging === i && dragAt ? dragAt : toLatLng(vertices[i]!)
            }
            // A marker's icon can't be swapped in place, so the key does it.
            key={`v${i}${selectedVertex === i ? 's' : ''}`}
            icon={selectedVertex === i ? selectedCircularIcon : circularIcon}
            eventHandlers={{
              drag(e) {
                setDragAt(e.target.getLatLng());
              },
              click() {
                dispatch(
                  selectFeature({
                    type: 'vertex',
                    id: index,
                    part,
                    vertex: i,
                  }),
                );
              },
              dragstart() {
                // One history entry for the whole gesture, written on dragend.
                setUrlUpdatingEnabled(false);

                setDragging(i);

                handleDragStart();
              },
              dragend(e) {
                setUrlUpdatingEnabled(true);

                // The store first, so the marker can't snap back for a frame.
                moveTo(i, e.target.getLatLng());

                setDragging(undefined);

                setDragAt(undefined);

                handleDragEnd();
              },
            }}
          >
            {m && i > 0 && (
              <Tooltip className="compact" offset={[-4, 0]} direction="right">
                <span>
                  {i > 1 && (
                    <>
                      ∑ {formatDistance(m.cumDist, language)}
                      <br />
                    </>
                  )}
                  ↔ {formatDistance(m.segDist, language)}
                  <br />∡ {formatAzimuth(m.azimuth, language)}
                </span>
              </Tooltip>
            )}
          </Marker>
        );
      })}
    </>
  );
}
