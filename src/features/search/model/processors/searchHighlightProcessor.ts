import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { fitMapToBbox } from '@features/map/fitMapToBbox.js';
import { layerInstancesSelector } from '@features/map/model/selectors.js';
import {
  fitOnceSettled,
  fitToUncovered,
  GENEROUS_MARGIN_PX,
} from '@features/map/panToUncovered.js';
import { integratedLayerDefMapSelector } from '@features/mapLibrary/model/selectors.js';
import { osmLoad } from '@features/osm/model/osmActions.js';
import { sameSelection } from '@shared/selection.js';
import {
  featureIdsEqual,
  OsmFeatureIdSchema,
} from '@shared/types/featureId.js';
import bbox from '@turf/bbox';
import { searchSelectResult } from '../actions.js';
import { hasGeometry } from '../resultUtils.js';

/** How close a picked point is brought from further out. */
const POINT_ZOOM = 15;

/**
 * Keeps a result that is already on the map from being taken back to the
 * stand-in the list holds it in — picking a geocoding hit a second time would
 * otherwise drop the element loaded for it and fetch it again. The pick still
 * goes through, so it makes its result the active one; only the result itself
 * is swapped for the one already shown.
 *
 * `incomplete` is what tells the two apart, not geometry: a geocoding hit
 * arrives with a centroid, so it has geometry from the start and is still
 * waiting for the outline and the rest of its tags.
 */
export const searchHighlightTrafo: Processor<typeof searchSelectResult> = {
  actionCreator: searchSelectResult,
  transform({ action, getState }) {
    if (!action.payload?.result.incomplete) {
      return action;
    }

    const { id } = action.payload.result;

    const shown = getState().search.selectedResults.find((result) =>
      featureIdsEqual(id, result.id),
    );

    return shown && !shown.incomplete && hasGeometry(shown)
      ? { ...action, payload: { ...action.payload, result: shown } }
      : action;
  },
};

export const searchHighlightProcessor: Processor<typeof searchSelectResult> = {
  actionCreator: searchSelectResult,

  handle: async ({ action, dispatch, getState, prevState }) => {
    if (!action.payload) {
      return;
    }

    const { id, geojson, incomplete } = action.payload.result;

    const parsed = incomplete ? OsmFeatureIdSchema.safeParse(id) : undefined;

    if (parsed?.success) {
      dispatch(
        osmLoad({
          ids: [parsed.data],
          // A result that is nothing but an id has nothing to fit to yet, so
          // the map is taken to the element once it lands instead.
          focus:
            action.payload.focus === false || hasGeometry(action.payload.result)
              ? false
              : (action.payload.focus ?? true),
        }),
      );
    }

    // The fit belongs to the result being looked at. An element kept on the map
    // while its fetch ran lands after the user has moved on to another one, and
    // would otherwise yank the map back to itself.
    const { selection } = getState().main;

    if (
      action.payload.focus !== false &&
      hasGeometry(action.payload.result) &&
      selection?.type === 'search' &&
      featureIdsEqual(selection.id, id)
    ) {
      let extent: [number, number, number, number] | undefined;

      try {
        const b = bbox(geojson);

        extent = [b[0], b[1], b[2], b[3]];
      } catch {
        // ignore
      }

      if (!extent) {
        return;
      }

      // Picked again, the move is all there is to go back from; not where the
      // first pick was nothing but an id, with no place to move to.
      const shown = sameSelection(selection, prevState.main.selection)
        ? prevState.search.selectedResults.find((result) =>
            featureIdsEqual(id, result.id),
          )
        : undefined;

      const rideEntry = !shown || !hasGeometry(shown);

      // Only where it is out of sight, or behind a panel, and at the same zoom —
      // measured once a selection toolbar coming with it is up, as it may cover it.
      if (action.payload.focus === 'pan') {
        const at = extent;

        fitOnceSettled(() => {
          // Back may have been pressed meanwhile.
          if (sameSelection(getState().main.selection, selection)) {
            void fitToUncovered(dispatch, at, {
              ifHidden: true,
              margin: GENEROUS_MARGIN_PX,
              keepZoom: true,
              rideEntry,
            });
          }
        }, prevState.main.selection?.type !== 'search');
      } else {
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

        await fitMapToBbox(dispatch, extent, {
          // A point fits at any zoom, so it would always end up at the limit.
          maxZoom: isPoint
            ? Math.max(getState().map.zoom, Math.min(POINT_ZOOM, nativeZoom))
            : Math.min(action.payload.result.zoom ?? 18, nativeZoom),
          rideEntry,
        });
      }
    }
  },
};
