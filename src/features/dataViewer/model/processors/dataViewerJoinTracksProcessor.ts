import { selectFeature } from '@app/store/actions.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { dataViewerJoinTracks } from '../actions.js';

/**
 * Keeps the selection on the track the join produced: it sits where the target
 * was, minus the joined-in track when that came before it.
 */
export const dataViewerJoinTracksProcessor: Processor<
  typeof dataViewerJoinTracks
> = {
  actionCreator: dataViewerJoinTracks,
  handle: ({ prevState, getState, dispatch, action }) => {
    // A join it could not make changes nothing.
    if (
      getState().trackViewer.trackGeojson === prevState.trackViewer.trackGeojson
    ) {
      return;
    }

    const { target, other } = action.payload;

    dispatch(
      selectFeature({ type: 'feature', id: target - (other < target ? 1 : 0) }),
    );
  },
};
