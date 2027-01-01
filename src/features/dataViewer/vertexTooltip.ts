import { useSyncExternalStore } from 'react';

// Whether a vertex's tooltip has the profile's figures, whose own gives way.
let shown = false;

const listeners = new Set<() => void>();

export function setVertexTooltipShown(value: boolean): void {
  if (shown !== value) {
    shown = value;

    for (const listener of listeners) {
      listener();
    }
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export const useVertexTooltipShown = (): boolean =>
  useSyncExternalStore(subscribe, () => shown);
