import type { DragRotateOptions } from 'maplibre-gl';
import type { DragRotation } from '../model/actions.js';
import type { MapState } from '../model/reducer.js';

/**
 * How a right-drag turns the map now: about its center while following, as
 * turning about the pointer moves the center, which following owns.
 */
export function effectiveDragRotation({
  dragRotation,
  gpsTracked,
}: Pick<MapState, 'dragRotation' | 'gpsTracked'>): DragRotation {
  return gpsTracked && dragRotation === 'pointer' ? 'linear' : dragRotation;
}

/** MapLibre's options for how a right-drag turns the map. */
export function dragRotateOptions(rotation: DragRotation): DragRotateOptions {
  return rotation === 'pointer'
    ? { around: 'pointer' }
    : { around: 'center', movement: rotation };
}
