import { clearMapFeatures } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { elevationCoverage } from '@shared/geoutils.js';
import { isRecording } from '../trackChannels.js';
import type { TrackLine } from '../trackSelection.js';
import { loadDataViewerMessages } from '../translations/loadDataViewerMessages.js';
import { dataViewerSetData, dataViewerSetShowInfo } from './actions.js';
import type { ElevationDecision } from './reducer.js';

/**
 * The stats depend on elevation: a recording missing some is asked about
 * first, any other line is read from the terrain.
 */
export const infoNeedsElevationPrompt = (
  decision: ElevationDecision,
  line: TrackLine,
) =>
  decision === 'undecided' &&
  isRecording(line) &&
  elevationCoverage([line]) !== 'full';

/** Fixed id, so turning More info off or selecting a non-line removes it. */
export const TRACK_INFO_TOAST_ID = 'dataViewer.trackInfo';

/** Selecting another line keeps the panel, which then describes that one. */
export const trackInfoStale = ({ main: { selection } }: RootState) =>
  selection?.type !== 'feature' && selection?.type !== 'vertex';

/**
 * Toast showing the loaded track's stats (distance, elevation min/max, ascent,
 * descent…). Shared by the "more info" button and the elevation prompt's `info`
 * consumer so both render the same panel once elevation is settled.
 */
export const trackInfoToast = toastsAdd({
  id: TRACK_INFO_TOAST_ID,
  messageKey: 'info',
  messageLoader: loadDataViewerMessages,
  cancelType: [clearMapFeatures.type, dataViewerSetData.type],
  statePredicate: trackInfoStale,
  style: 'info',
  // Its × turns More info off.
  onClose: dataViewerSetShowInfo(false),
});
