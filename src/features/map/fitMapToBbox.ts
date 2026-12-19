import { ridingEntry } from '@app/url/urlUpdating.js';
import type { Dispatch } from '@reduxjs/toolkit';
import {
  type Bbox,
  controllerToFit,
  type FitOptions,
  type MapController,
} from './mapController.js';
import { mapRefocus } from './model/actions.js';

export type { FitOptions };

type MoveOptions = FitOptions & {
  /** The app's own move to what was opened; see `ridingEntry`. */
  rideEntry?: boolean;
};

/**
 * Point the map at a [west, south, east, north] bbox, through the store: the
 * view lives there and the map is refocused from it, so a fit that told the map
 * alone would leave the two disagreeing — the map on the extent, the store and
 * the URL still on the place before it, ready to pull the map back the next
 * time anything refocuses.
 *
 * No-op for a non-finite bbox (empty/invalid geometry yields Infinity/NaN),
 * when the map has been unmounted while awaiting it, or when an `area` leaves
 * no room to fit into.
 */
export async function fitMapToBbox(
  dispatch: Dispatch,
  bbox: Bbox,
  options?: MoveOptions,
): Promise<void> {
  const controller = await controllerToFit(bbox);

  if (controller) {
    fitLoadedMap(controller, dispatch, bbox, options);
  }
}

/** `fitMapToBbox` once the map is at hand and the bbox known to be finite. */
export function fitLoadedMap(
  controller: MapController,
  dispatch: Dispatch,
  bbox: Bbox,
  { rideEntry, ...options }: MoveOptions = {},
): void {
  const view = controller.fitView(bbox, options);

  if (!view) {
    return;
  }

  // Fitting is a jump to something the user asked to see, so it ends GPS
  // following — decided here rather than at each call site so a new caller
  // can't quietly inherit the wrong behavior.
  const move = () => {
    dispatch(mapRefocus({ ...view, gpsTracked: false }));
  };

  if (rideEntry) {
    ridingEntry(move);
  } else {
    move();
  }
}
