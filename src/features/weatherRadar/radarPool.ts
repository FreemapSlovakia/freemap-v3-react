import { useSyncExternalStore } from 'react';

/** A radar frame's tiles drawn among the maps, at its layer's opacity or none. */
export type RadarPoolFrame = {
  id: string;
  tiles: string[];
  /** The feed's zoom band, as the tiles count it. */
  minZoom: number;
  maxZoom: number;
  shown: boolean;
};

const EMPTY: RadarPoolFrame[] = [];

let pool = EMPTY;

const listeners = new Set<() => void>();

/**
 * `MaplibreRadarLayer`'s frames, for the map style to draw. `quietly` where the
 * map already shows the change, so the style isn't rebuilt for it.
 */
export function setRadarPool(frames: RadarPoolFrame[], quietly = false): void {
  pool = frames.length ? frames : EMPTY;

  if (quietly) {
    return;
  }

  for (const listener of listeners) {
    listener();
  }
}

export function useRadarPool(): RadarPoolFrame[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    () => pool,
  );
}
