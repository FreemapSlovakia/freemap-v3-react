import type { RootState } from '@app/store/store.js';
import { isViewKept } from '@app/url/urlUpdating.js';
import { fitMapToBbox } from '@features/map/fitMapToBbox.js';
import {
  type Bbox,
  mapControllerPromise,
} from '@features/map/mapController.js';
import { layerInstancesSelector } from '@features/map/model/selectors.js';
import { integratedLayerDefMapSelector } from '@features/mapLibrary/model/selectors.js';
import type { Dispatch } from '@reduxjs/toolkit';
import { sameSelection } from '@shared/selection.js';
import { featureIdsEqual, type OsmFeatureId } from '@shared/types/featureId.js';
import { bbox } from '@turf/bbox';
import { hasGeometry } from './resultUtils.js';
import { isResultLoadingSelector } from './selectors.js';

/** How close a picked point is brought from further out. */
const POINT_ZOOM = 15;

/** Fits the map to a result's extent, no closer than the base map has tiles. */
export function fitToExtent(
  dispatch: Dispatch,
  getState: () => RootState,
  extent: Bbox,
  { zoom = 18, rideEntry }: { zoom?: number; rideEntry: boolean },
): Promise<void> {
  const defs = integratedLayerDefMapSelector(getState());

  // A preset's layer goes by its own kind, a loose map by its def's.
  const baseDef = layerInstancesSelector(getState())
    .filter((inst) => (inst.kind ?? defs[inst.type]?.layer) === 'base')
    .map((inst) => defs[inst.type])
    .find((def) => def !== undefined);

  const nativeZoom =
    (baseDef && 'maxNativeZoom' in baseDef
      ? baseDef.maxNativeZoom
      : undefined) ?? 16;

  const isPoint = extent[0] === extent[2] && extent[1] === extent[3];

  return fitMapToBbox(dispatch, extent, {
    // A point fits at any zoom, so it would always end up at the limit.
    maxZoom: isPoint
      ? Math.max(getState().map.zoom, Math.min(POINT_ZOOM, nativeZoom))
      : Math.min(zoom, nativeZoom),
    rideEntry,
  });
}

// Degrees the center may differ by as the map settles, unmoved.
const MOVED_BY = 1e-4;

let linkFit: { ids: OsmFeatureId[]; asked: RootState } | null = null;

/**
 * Sets the elements the link just followed is to take the map to, or `null` for
 * none; an earlier link's are dropped either way. `asked` is the state then.
 */
export function requestLinkFit(
  ids: OsmFeatureId[] | null,
  asked: RootState,
): void {
  linkFit = ids?.length ? { ids, asked } : null;
}

/**
 * Whether the map went elsewhere, or started following a position. The jump of
 * a first visit to where its IP address is doesn't count.
 */
function movedSince({ map: from }: RootState, state: RootState): boolean {
  const { map: to, geoip } = state;

  if (to.gpsTracked) {
    return !from.gpsTracked;
  }

  const isAt = (lat?: number, lon?: number) =>
    lat !== undefined &&
    lon !== undefined &&
    Math.abs(to.lat - lat) <= MOVED_BY &&
    Math.abs(to.lon - lon) <= MOVED_BY;

  // TODO a zoom about the center goes unnoticed while the entry is `unnamed`.
  return !isAt(from.lat, from.lon) && !isAt(geoip.lat, geoip.lon);
}

/**
 * Takes the map to the elements `requestLinkFit` set, all at once, as soon as
 * none of them is loading. Not once something else is selected or the map has
 * moved, nor from a view come back to.
 */
export async function fitToLinkedElements(
  dispatch: Dispatch,
  getState: () => RootState,
): Promise<void> {
  // Before the checks: much can happen until the map is there.
  await mapControllerPromise;

  const state = getState();

  if (
    !linkFit ||
    linkFit.ids.some((id) => isResultLoadingSelector(state, id))
  ) {
    return;
  }

  const { ids, asked } = linkFit;

  linkFit = null;

  const { selection } = state.main;

  if (
    isViewKept() ||
    movedSince(asked, state) ||
    (selection && !sameSelection(selection, asked.main.selection))
  ) {
    return;
  }

  const boxes = state.search.selectedResults
    .filter(
      (result) =>
        hasGeometry(result) && ids.some((id) => featureIdsEqual(id, result.id)),
    )
    .map((result) => bbox(result.geojson));

  if (boxes.length > 0) {
    await fitToExtent(
      dispatch,
      getState,
      [
        Math.min(...boxes.map((b) => b[0])),
        Math.min(...boxes.map((b) => b[1])),
        Math.max(...boxes.map((b) => b[2])),
        Math.max(...boxes.map((b) => b[3])),
      ],
      { rideEntry: true },
    );
  }
}
