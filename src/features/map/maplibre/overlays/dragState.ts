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
