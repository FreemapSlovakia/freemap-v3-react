import { openModal } from '@shared/components/ModalProvider.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  type JoinEnds,
  joinBreaksTimes,
  type TrackJoinMode,
} from '../joinTracks.js';
import { isTrackLine } from '../trackSelection.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

type Join = {
  /** The indices of the joined features. */
  target: number;
  other: number;
  mode: TrackJoinMode;
  ends: JoinEnds;
};

/** Runs `join`, after a question where the ends picked upset recorded times. */
export function useConfirmJoin(): (what: Join, join: () => void) => void {
  const dm = useDataViewerMessages();

  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  return ({ target, other, mode, ends }, join) => {
    const a = features?.[target];

    const b = features?.[other];

    if (
      !a ||
      !b ||
      !isTrackLine(a) ||
      !isTrackLine(b) ||
      !joinBreaksTimes(a, b, mode, ends)
    ) {
      join();

      return;
    }

    // Not `useConfirm`, which would cancel as the context menu closes.
    openModal({
      title: dm?.join.action,
      message: dm?.join.timesBroken({ item: dm.join.action }),
      confirmLabel: dm?.join.action,
    }).then(({ result }) => {
      if (result === 'confirm') {
        join();
      }
    });
  };
}
