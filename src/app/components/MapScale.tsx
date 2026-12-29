import { onMapController } from '@features/map/mapController.js';
import { useZoomGridOffset } from '@features/map/useZoomGridOffset.js';
import { metersPerPixel } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { type ReactElement, useEffect, useState } from 'react';
import styles from './MapScale.module.css';

// The widest the bar gets, which `.scale` reserves in Main.module.css.
const MAX_WIDTH = 100;

/** 1, 2, 3 or 5 times a power of ten, at most `n`. */
export function roundScale(n: number): number {
  const pow10 = 10 ** (`${Math.floor(n)}`.length - 1);

  const d = n / pow10;

  return pow10 * (d >= 10 ? 10 : d >= 5 ? 5 : d >= 3 ? 3 : d >= 2 ? 2 : 1);
}

/**
 * The scale at the map's center, in the bottom bar
 * rather than in a map corner, so the map toolbar wraps around it; follows
 * the map as it moves, the store's view until it does.
 */
export function MapScale({ className }: { className?: string }): ReactElement {
  const storeZoom = useAppSelector((state) => state.map.zoom);

  const storeLat = useAppSelector((state) => state.map.lat);

  const [live, setLive] = useState<{ lat: number; zoom: number }>();

  useEffect(
    () =>
      onMapController((controller) =>
        controller.onMove(() => {
          setLive({ lat: controller.center().lat, zoom: controller.zoom() });
        }),
      ),
    [],
  );

  // What the ground is drawn at, not the zoom the user sees.
  const offset = useZoomGridOffset();

  const { lat, zoom } = live ?? { lat: storeLat, zoom: storeZoom };

  const maxMeters = MAX_WIDTH * metersPerPixel(zoom + offset, lat);

  const meters = roundScale(maxMeters);

  return (
    <div className={className}>
      <div
        className={styles['line']}
        style={{ width: Math.round((MAX_WIDTH * meters) / maxMeters) }}
      >
        {meters < 1000 ? `${meters} m` : `${meters / 1000} km`}
      </div>
    </div>
  );
}
