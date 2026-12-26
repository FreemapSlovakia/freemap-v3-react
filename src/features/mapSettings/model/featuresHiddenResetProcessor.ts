import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import type { RootState } from '@app/store/store.js';
import {
  mapFeaturesUnhide,
  mapSetFeaturesHidden,
} from '@features/map/model/actions.js';
import { anyFeatureDrawn, isFeatureOnMap } from '../mapFeatureCounts.js';

// Hidden when the map gets its first feature or loses its last one, they show.
export const featuresHiddenResetProcessor: Processor = {
  stateChangePredicate: anyFeatureDrawn,
  statePredicate: (state) => state.map.featuresHidden,
  handle: ({ dispatch }) => {
    dispatch(mapSetFeaturesHidden(false));
  },
};

/** The features hidden one by one that have no row in the panel. */
const goneHidden = (state: RootState) =>
  state.map.hiddenFeatures.filter((id) => !isFeatureOnMap(state, id));

/**
 * A feature hidden on its own shows again once it leaves the map, so it comes
 * back seen. What the user does to show one is in `featureShownBy`.
 */
export const featureHiddenResetProcessor: Processor = {
  statePredicate: (state) => goneHidden(state).length > 0,
  handle: ({ getState, dispatch }) => {
    dispatch(mapFeaturesUnhide(goneHidden(getState())));
  },
};
