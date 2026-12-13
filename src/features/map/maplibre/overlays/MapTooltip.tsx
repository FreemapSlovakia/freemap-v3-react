import { Marker } from '@vis.gl/react-maplibre';
import clsx from 'clsx';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import styles from './MapTooltip.module.css';

type Props = {
  lat: number;
  lon: number;
  /** How far above the point the arrow's tip is, in pixels. */
  above: number;
  children: ReactNode;
  /** Takes the pointer; a click on it goes no further than `onClick`. */
  onClick?: () => void;
  onHover?: (hovered: boolean) => void;
};

/**
 * Rich content above a point, as Leaflet's `top` tooltip: an HTML marker,
 * which follows the point at once where a symbol would fade.
 */
export function MapTooltip({
  lat,
  lon,
  above,
  children,
  onClick,
  onHover,
}: Props): ReactElement {
  const interactive = Boolean(onClick || onHover);

  const ref = useRef<HTMLDivElement>(null);

  // Natively, at the element: the marker sits in the map's canvas container,
  // whose listeners see a press before React's root would stop it, and take a
  // click on the label for one on the map. So the click never reaches React.
  useEffect(() => {
    const element = ref.current;

    if (!element || !interactive) {
      return;
    }

    const stop = (e: Event) => e.stopPropagation();

    const handleClick = (e: Event) => {
      e.stopPropagation();

      onClick?.();
    };

    const events = ['mousedown', 'mouseup', 'dblclick', 'touchstart'];

    for (const type of events) {
      element.addEventListener(type, stop);
    }

    element.addEventListener('click', handleClick);

    return () => {
      for (const type of events) {
        element.removeEventListener(type, stop);
      }

      element.removeEventListener('click', handleClick);
    };
  }, [interactive, onClick]);

  // Centered by whole pixels: a `bottom` anchor's -50% lands the text on half
  // pixels, which the browser blurs.
  const [size, setSize] = useState<{ width: number; height: number }>();

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    // Not while the marker is still detached, where it measures 0 × 0; the
    // observer reports it once attached.
    const measure = () => {
      if (element.isConnected && element.offsetWidth) {
        setSize({ width: element.offsetWidth, height: element.offsetHeight });
      }
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <Marker
      longitude={lon}
      latitude={lat}
      anchor="top-left"
      offset={[
        -Math.round((size?.width ?? 0) / 2),
        -(size?.height ?? 0) - above - 6,
      ]}
      // Over the pins, which take 1.
      style={{
        pointerEvents: interactive ? 'auto' : 'none',
        zIndex: 2,
        // Explicit: the marker doesn't unset a key that goes `undefined`.
        visibility: size ? 'visible' : 'hidden',
      }}
    >
      <div
        ref={ref}
        className={clsx(styles['tooltip'], onClick && styles['interactive'])}
        onMouseEnter={onHover && (() => onHover(true))}
        onMouseLeave={onHover && (() => onHover(false))}
      >
        {children}
      </div>
    </Marker>
  );
}
