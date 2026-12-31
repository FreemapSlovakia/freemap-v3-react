import { nearLon } from '@shared/geoutils.js';
import { canHover } from '@shared/platform.js';
import type { LatLon } from '@shared/types/common.js';
import {
  getMapController,
  type MapFeature,
  type SnapLines,
} from './mapController.js';

/** Within this, about a centimetre, two places are the same. */
const SAME_DEG = 1e-7;

type Options = {
  /** Where the menu's item puts a point. */
  target: LatLon;
  /** Where the menu was opened, before it was snapped. */
  clicked: LatLon;
  /** Whether a feature takes a plain click there. */
  takesClick: boolean;
  /** As the toggle says. */
  snapping: boolean;
  /** As the clicks of the tool have them. */
  skip: (feature: MapFeature) => boolean;
  own?: SnapLines;
  canSnapTo?: (at: LatLon) => boolean;
};

/**
 * The click where the menu was opened that puts a point at the same place as its
 * item, a plain one if both do; none by touch.
 */
export function sameClick({
  target,
  clicked,
  takesClick,
  snapping,
  skip,
  own,
  canSnapTo,
}: Options): { ctrl: boolean } | undefined {
  const controller = getMapController();

  if (!controller || !canHover()) {
    return undefined;
  }

  const snap = controller.snapAt(controller.toPoint(clicked), skip, own);

  const snapped = snap && (canSnapTo?.(snap) ?? true) ? snap : clicked;

  const isTarget = ({ lat, lon }: LatLon) =>
    Math.abs(lat - target.lat) < SAME_DEG &&
    Math.abs(nearLon(lon, target.lon) - target.lon) < SAME_DEG;

  const ctrl = [false, true].find(
    (ctrl) =>
      (ctrl || !takesClick) && isTarget(ctrl === snapping ? clicked : snapped),
  );

  return ctrl === undefined ? undefined : { ctrl };
}
