import { nearLon } from '@shared/geoutils.js';
import { canHover } from '@shared/platform.js';
import type { LatLon } from '@shared/types/common.js';
import { clickSnap, type SnapRules } from './clickSnap.js';
import { getMapController } from './mapController.js';

/** Within this, about a centimetre, two places are the same. */
const SAME_DEG = 1e-7;

type Options = SnapRules & {
  /** Where the menu's item puts a point. */
  target: LatLon;
  /** Where the menu was opened, before it was snapped. */
  clicked: LatLon;
  /** Whether a feature takes a plain click there. */
  takesClick: boolean;
  /** As the toggle says. */
  snapping: boolean;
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
  ...rules
}: Options): { ctrl: boolean } | undefined {
  const controller = getMapController();

  if (!controller || !canHover()) {
    return undefined;
  }

  const snapped = clickSnap(controller.toPoint(clicked), rules) ?? clicked;

  const isTarget = ({ lat, lon }: LatLon) =>
    Math.abs(lat - target.lat) < SAME_DEG &&
    Math.abs(nearLon(lon, target.lon) - target.lon) < SAME_DEG;

  const ctrl = [false, true].find(
    (ctrl) =>
      (ctrl || !takesClick) && isTarget(ctrl === snapping ? clicked : snapped),
  );

  return ctrl === undefined ? undefined : { ctrl };
}
