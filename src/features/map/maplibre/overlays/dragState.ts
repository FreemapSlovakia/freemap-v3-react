let dragging = false;

/**
 * Whether something on the map is being dragged — a pin, a drawn feature, a
 * handle, a swing. Hover effects stand down meanwhile: what passes under the
 * pointer isn't being pointed at.
 */
export function isMapDragging(): boolean {
  return dragging;
}

export function setMapDragging(on: boolean): void {
  dragging = on;
}

let callOff: (() => void) | undefined;

/** A press that a drag took but hasn't travelled yet, by its undo; or none. */
export function setPendingDrag(undo: (() => void) | undefined): void {
  callOff = undo;
}

export function hasPendingDrag(): boolean {
  return callOff !== undefined;
}

/** Calls such a drag off, for a long press. */
export function callOffPendingDrag(): void {
  callOff?.();
}

/** A drag's release fires a click on the map; it isn't one (`useMapClick`). */
export function swallowReleaseClick(): void {
  window.preventMapClick = true;

  window.setTimeout(() => {
    window.preventMapClick = false;
  });
}

let turning = false;

/**
 * Whether the compass is being dragged, moving the map on each pointer move;
 * the map syncs the store once, as the drag ends.
 */
export function isCompassTurning(): boolean {
  return turning;
}

export function setCompassTurning(on: boolean): void {
  turning = on;
}
