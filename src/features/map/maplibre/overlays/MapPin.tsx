import { pointerOwnedSelector } from '@app/store/selectors.js';
import {
  MarkerIcon,
  type MarkerIconProps,
  markerShape,
} from '@shared/components/MarkerIcon.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Marker } from '@vis.gl/react-maplibre';
import type { Marker as MaplibreMarker } from 'maplibre-gl';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { isMapDragging, setMapDragging } from './dragState.js';
import { MapTooltip } from './MapTooltip.js';

const PIN = markerShape(undefined);

export type LonLat = { lat: number; lon: number };

type Props = {
  lat: number;
  lon: number;
  icon: MarkerIconProps;
  opacity?: number;
  /** Over the other pins, or under them. */
  zIndex?: number;
  /** Shown while hovered, or always where `permanentTooltip`. */
  tooltip?: ReactNode;
  permanentTooltip?: boolean;
  /** The tooltip stays through a drag, following it: what it says is live. */
  dragTooltip?: boolean;
  onDragStart?: () => void;
  onDrag?: (at: LonLat) => void;
  onDragEnd?: (at: LonLat) => void;
  /**
   * Held at the drop until this changes, for a drop a processor answers later;
   * without it, the pin takes its props again on the drop.
   */
  heldUntil?: unknown;
  /**
   * The pin of the mode owning the pointer, which stays interactive while the
   * others go click-through, as Leaflet's `fm-active-overlay`.
   */
  owned?: boolean;
};

/**
 * One of the app's pins as an HTML marker, as `RichMarker` is in Leaflet: one
 * that is dragged, or carries rich content, rather than one of many, which
 * `PointsOverlay` draws. Its presses stay its own, which the map's listeners
 * would take for a press on the map.
 */
export function MapPin({
  lat,
  lon,
  icon,
  opacity,
  zIndex,
  tooltip,
  permanentTooltip,
  dragTooltip,
  onDragStart,
  onDrag,
  onDragEnd,
  heldUntil,
  owned,
}: Props): ReactElement {
  const pointerOwned = useAppSelector(pointerOwnedSelector);

  const ref = useRef<MaplibreMarker>(null);

  const draggable =
    (owned || !pointerOwned) && Boolean(onDragStart || onDrag || onDragEnd);

  const interactive =
    draggable ||
    ((owned || !pointerOwned) && Boolean(tooltip) && !permanentTooltip);

  const [hovered, setHovered] = useState(false);

  const [dragging, setDragging] = useState(false);

  // Where a drag has it, which the store hears only on the drop.
  const [dragAt, setDragAt] = useState<LonLat | null>(null);

  const draggingRef = useRef(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the answer to a drop
  useEffect(() => {
    if (!draggingRef.current) {
      setDragAt(null);
    }
  }, [heldUntil]);

  // Unmounted mid-drag, no `dragend` comes to undo what `dragstart` set.
  useEffect(
    () => () => {
      if (draggingRef.current) {
        setMapDragging(false);

        window.preventMapClick = false;
      }
    },
    [],
  );

  // After the marker's own listeners on its element: they still run. Not
  // `touchstart`, from which the map starts a marker's drag.
  useEffect(() => {
    const element = ref.current?.getElement();

    if (!element || !interactive) {
      return;
    }

    const stop = (e: Event) => e.stopPropagation();

    const events = ['click', 'dblclick', 'contextmenu'];

    for (const type of events) {
      element.addEventListener(type, stop);
    }

    return () => {
      for (const type of events) {
        element.removeEventListener(type, stop);
      }
    };
  }, [interactive]);

  const at = dragAt ?? { lat, lon };

  return (
    <>
      <Marker
        ref={ref}
        // Where the drag has it: react-maplibre puts a marker back at its props
        // on every render, which mid-drag would drop it there.
        longitude={at.lon}
        latitude={at.lat}
        anchor="top-left"
        offset={[-PIN.anchor[0], -PIN.anchor[1]]}
        draggable={draggable}
        style={{
          pointerEvents: interactive ? 'auto' : 'none',
          zIndex,
        }}
        onDragStart={({ lngLat }) => {
          setDragAt({ lat: lngLat.lat, lon: lngLat.lng });

          setDragging(true);

          draggingRef.current = true;

          setMapDragging(true);

          // A drop's release fires a click on the map; it isn't one.
          window.preventMapClick = true;

          onDragStart?.();
        }}
        onDrag={({ lngLat }) => {
          const next = { lat: lngLat.lat, lon: lngLat.lng };

          setDragAt(next);

          onDrag?.(next);
        }}
        onDragEnd={({ lngLat }) => {
          setDragging(false);

          draggingRef.current = false;

          if (heldUntil === undefined) {
            setDragAt(null);
          }

          setMapDragging(false);

          window.setTimeout(() => {
            window.preventMapClick = false;
          });

          onDragEnd?.({ lat: lngLat.lat, lon: lngLat.lng });
        }}
      >
        <div
          // Not on the marker, whose opacity MapLibre sets itself.
          style={{ width: PIN.size[0], height: PIN.size[1], opacity }}
          onMouseEnter={() => setHovered(!isMapDragging())}
          onMouseLeave={() => setHovered(false)}
        >
          <MarkerIcon {...icon} />
        </div>
      </Marker>

      {tooltip && (dragging ? dragTooltip : permanentTooltip || hovered) && (
        <MapTooltip lat={at.lat} lon={at.lon} above={-PIN.labelAnchor[1]}>
          {tooltip}
        </MapTooltip>
      )}
    </>
  );
}
