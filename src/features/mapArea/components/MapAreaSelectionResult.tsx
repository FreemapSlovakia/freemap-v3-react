import {
  setMapDragging,
  swallowReleaseClick,
} from '@features/map/maplibre/overlays/dragState.js';
import { useOwnPresses } from '@features/map/maplibre/overlays/ownPresses.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { bboxPolygon } from '@turf/bbox-polygon';
import {
  Layer,
  Marker,
  type MarkerDragEvent,
  Source,
} from '@vis.gl/react-maplibre';
import clsx from 'clsx';
import type { Marker as MaplibreMarker } from 'maplibre-gl';
import {
  type ComponentProps,
  type ReactElement,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useDispatch } from 'react-redux';
import { type Bbox, mapAreaSetSelecting } from '../model/actions.js';
import classes from './MapAreaSelectionResult.module.css';

const SOURCE = 'fm-map-area';

const NESW_CORNER = clsx(classes['cornerHandle'], classes['cursorNesw']);

const NWSE_CORNER = clsx(classes['cornerHandle'], classes['cursorNwse']);

// What each handle's drag changes: a corner its two edges, a side its own.
// [w, s, e, n] indices for the longitude and the latitude, or null for none.
// The corners last, over the sides.
const HANDLES: [
  lon: 0 | 2 | null,
  lat: 1 | 3 | null,
  className: string | undefined,
][] = [
  [null, 1, classes['sideHandleH']],
  [2, null, classes['sideHandleV']],
  [null, 3, classes['sideHandleH']],
  [0, null, classes['sideHandleV']],
  [0, 1, NESW_CORNER],
  [2, 1, NWSE_CORNER],
  [2, 3, NESW_CORNER],
  [0, 3, NWSE_CORNER],
];

/** The selected area's box and its handles. */
export function MapAreaSelectionResult(): ReactElement | null {
  const dispatch = useDispatch();

  const bbox = useAppSelector((state) => state.mapArea.selecting);

  // The box as the move handle's drag began. Measured from its centre, not
  // from `dragstart`'s position: MapLibre moves the marker before firing it.
  const moveStart = useRef<Bbox | null>(null);

  const data = useMemo(() => bbox && bboxPolygon(bbox), [bbox]);

  if (!bbox || !data) {
    return null;
  }

  const [w, s, e, n] = bbox;

  const set = (
    lonIndex: 0 | 2 | null,
    latIndex: 1 | 3 | null,
    { lngLat }: MarkerDragEvent,
  ) => {
    const next = [...bbox] as Bbox;

    if (lonIndex !== null) {
      next[lonIndex] = lngLat.lng;
    }

    if (latIndex !== null) {
      next[latIndex] = lngLat.lat;
    }

    dispatch(mapAreaSetSelecting(next));
  };

  const at = (lonIndex: 0 | 2 | null, latIndex: 1 | 3 | null) => ({
    longitude: lonIndex === null ? (w + e) / 2 : bbox[lonIndex],
    latitude: latIndex === null ? (s + n) / 2 : bbox[latIndex],
  });

  return (
    <>
      <Source id={SOURCE} type="geojson" data={data}>
        <Layer
          id={`${SOURCE}/fill`}
          type="fill"
          beforeId={SLOTS.labels}
          paint={{ 'fill-color': '#3388ff', 'fill-opacity': 0.15 }}
        />

        <Layer
          id={`${SOURCE}/line`}
          type="line"
          beforeId={SLOTS.labels}
          paint={{ 'line-color': '#3388ff', 'line-width': 2 }}
        />
      </Source>

      {HANDLES.map(([lonIndex, latIndex, className]) => (
        <Handle
          key={`${lonIndex}/${latIndex}`}
          {...at(lonIndex, latIndex)}
          onDrag={(e) => set(lonIndex, latIndex, e)}
          onDragEnd={(e) => set(lonIndex, latIndex, e)}
        >
          <div className={className} />
        </Handle>
      ))}

      <Handle
        {...at(null, null)}
        onDragStart={() => {
          moveStart.current = bbox;
        }}
        onDrag={({ lngLat }) => {
          const start = moveStart.current;

          if (!start) {
            return;
          }

          const dLon = lngLat.lng - (start[0] + start[2]) / 2;

          const dLat = lngLat.lat - (start[1] + start[3]) / 2;

          dispatch(
            mapAreaSetSelecting([
              start[0] + dLon,
              start[1] + dLat,
              start[2] + dLon,
              start[3] + dLat,
            ]),
          );
        }}
        onDragEnd={() => {
          moveStart.current = null;
        }}
      >
        <div className={classes['moveHandle']} />
      </Handle>
    </>
  );
}

/** A draggable handle whose presses, and the click a drag ends in, stay its own. */
function Handle({
  onDragStart,
  onDragEnd,
  ...props
}: ComponentProps<typeof Marker>): ReactElement {
  const ref = useRef<MaplibreMarker>(null);

  const draggingRef = useRef(false);

  // Unmounted mid-drag, no `dragend` comes to clear it.
  useEffect(
    () => () => {
      if (draggingRef.current) {
        setMapDragging(false);
      }
    },
    [],
  );

  useOwnPresses(ref);

  return (
    <Marker
      ref={ref}
      // Along the box's edges, which turn and tilt with the map.
      rotationAlignment="map"
      pitchAlignment="map"
      draggable
      {...props}
      onDragStart={(e) => {
        draggingRef.current = true;

        setMapDragging(true);

        swallowReleaseClick();

        onDragStart?.(e);
      }}
      onDragEnd={(e) => {
        draggingRef.current = false;

        setMapDragging(false);

        onDragEnd?.(e);

        swallowReleaseClick();
      }}
    />
  );
}
