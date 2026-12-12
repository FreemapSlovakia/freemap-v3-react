import { setMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  Layer,
  Marker,
  type MarkerDragEvent,
  Source,
} from '@vis.gl/react-maplibre';
import clsx from 'clsx';
import type { Feature, Polygon } from 'geojson';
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

// A drag's release fires a click on the map; it isn't one.
function preventMapClick() {
  window.preventMapClick = true;

  window.setTimeout(() => {
    window.preventMapClick = false;
  });
}

// What each handle's drag changes: a corner its two edges, a side its own.
// [w, s, e, n] indices for the longitude and the latitude, or null for none.
const CORNERS: [lon: 0 | 2, lat: 1 | 3, cursor: string][] = [
  [0, 1, classes['cursorNesw']!],
  [2, 1, classes['cursorNwse']!],
  [2, 3, classes['cursorNesw']!],
  [0, 3, classes['cursorNwse']!],
];

const SIDES: [lon: 0 | 2 | null, lat: 1 | 3 | null, horizontal: boolean][] = [
  [null, 1, true],
  [2, null, false],
  [null, 3, true],
  [0, null, false],
];

/** `MapAreaSelectionResult` on the MapLibre map: the box and its handles. */
export function MaplibreMapAreaSelectionResult(): ReactElement | null {
  const dispatch = useDispatch();

  const bbox = useAppSelector((state) => state.mapArea.selecting);

  // The box as the move handle's drag began. Measured from its centre, not
  // from `dragstart`'s position: MapLibre moves the marker before firing it.
  const moveStart = useRef<Bbox | null>(null);

  const data = useMemo((): Feature<Polygon> | null => {
    if (!bbox) {
      return null;
    }

    const [w, s, e, n] = bbox;

    return {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [w, s],
            [e, s],
            [e, n],
            [w, n],
            [w, s],
          ],
        ],
      },
    };
  }, [bbox]);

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

      {SIDES.map(([lonIndex, latIndex, horizontal], i) => (
        <Handle
          key={`side-${i}`}
          {...at(lonIndex, latIndex)}
          // Along the box's edges, which turn and tilt with the map.
          rotationAlignment="map"
          pitchAlignment="map"
          draggable
          onDragStart={preventMapClick}
          onDrag={(e) => set(lonIndex, latIndex, e)}
          onDragEnd={(e) => {
            set(lonIndex, latIndex, e);

            preventMapClick();
          }}
        >
          <div
            className={
              horizontal ? classes['sideHandleH'] : classes['sideHandleV']
            }
          />
        </Handle>
      ))}

      {CORNERS.map(([lonIndex, latIndex, cursor], i) => (
        <Handle
          key={`corner-${i}`}
          {...at(lonIndex, latIndex)}
          // Along the box's edges, which turn and tilt with the map.
          rotationAlignment="map"
          pitchAlignment="map"
          draggable
          onDragStart={preventMapClick}
          onDrag={(e) => set(lonIndex, latIndex, e)}
          onDragEnd={(e) => {
            set(lonIndex, latIndex, e);

            preventMapClick();
          }}
        >
          <div className={clsx(classes['cornerHandle'], cursor)} />
        </Handle>
      ))}

      <Handle
        {...at(null, null)}
        rotationAlignment="map"
        pitchAlignment="map"
        draggable
        onDragStart={() => {
          preventMapClick();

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

          preventMapClick();
        }}
      >
        <div className={classes['moveHandle']} />
      </Handle>
    </>
  );
}

/**
 * A draggable handle whose presses stay its own: an HTML marker sits in the
 * canvas container, whose listeners would take a click, right-click or long
 * press on it for one on the map. Stopped at the marker's element, after its
 * own drag listeners there.
 */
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

  useEffect(() => {
    const element = ref.current?.getElement();

    if (!element) {
      return;
    }

    const stop = (e: Event) => e.stopPropagation();

    // Not `touchstart`, from which the map starts a marker's drag.
    const events = ['click', 'dblclick', 'contextmenu'];

    for (const type of events) {
      element.addEventListener(type, stop);
    }

    return () => {
      for (const type of events) {
        element.removeEventListener(type, stop);
      }
    };
  }, []);

  return (
    <Marker
      ref={ref}
      {...props}
      onDragStart={(e) => {
        draggingRef.current = true;

        setMapDragging(true);

        onDragStart?.(e);
      }}
      onDragEnd={(e) => {
        draggingRef.current = false;

        setMapDragging(false);

        onDragEnd?.(e);
      }}
    />
  );
}
