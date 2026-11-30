import type { Feature, Position } from 'geojson';
import { useSyncExternalStore } from 'react';
import { moveVertex } from './vertexEditing.js';

/** A vertex being dragged, before the store gets it on dragend. */
export type VertexDragPreview = {
  index: number;
  part: number;
  vertex: number;
  position: Position;
};

// Outside Redux: a store update per pointer move re-renders the whole feature,
// which is what made dragging on a long line slow. Only the info panels listen.
let current: VertexDragPreview | undefined;

let frame: number | undefined;

const listeners = new Set<() => void>();

function notify() {
  frame = undefined;

  for (const listener of listeners) {
    listener();
  }
}

/** At most one notification per frame. */
export function setVertexDragPreview(preview: VertexDragPreview | undefined) {
  current = preview;

  if (preview === undefined) {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
    }

    notify();
  } else {
    frame ??= requestAnimationFrame(notify);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => current;

export function useVertexDragPreview(): VertexDragPreview | undefined {
  return useSyncExternalStore(subscribe, getSnapshot);
}

/** `feature` (at `index`) as it would be with the dragged vertex let go. */
export function withDragPreview<T extends Feature>(
  feature: T,
  index: number,
  preview: VertexDragPreview | undefined,
): T {
  return preview?.index === index
    ? (moveVertex(feature, preview.part, preview.vertex, preview.position) as T)
    : feature;
}
