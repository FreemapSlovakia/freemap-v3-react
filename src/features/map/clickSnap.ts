import type { LatLon } from '@shared/types/common.js';
import {
  getMapController,
  type MapFeature,
  type Point,
  type SnapLines,
} from './mapController.js';

/** What a tool's points snap to: the features but those skipped. */
export type SnapRules = {
  skip: (feature: MapFeature) => boolean;
  /** Lines of its own to snap to as well. */
  own?: SnapLines;
  /** Whether it may snap to this very place; anywhere unless given. */
  canSnapTo?: (at: LatLon) => boolean;
};

/** Where a click at this point of the screen snaps to, if anywhere. */
export function clickSnap(
  point: Point,
  { skip, own, canSnapTo }: SnapRules,
): LatLon | undefined {
  const snap = getMapController()?.snapAt(point, skip, own);

  return snap && (canSnapTo?.(snap) ?? true) ? snap : undefined;
}
