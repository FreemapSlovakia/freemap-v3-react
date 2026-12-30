import { useDataMergeMode } from '@features/dataViewer/hooks/useDataMergeMode.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import {
  Action,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import type { ReactElement, ReactNode } from 'react';
import { MdShapeLine } from 'react-icons/md';
import { useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';

type Props = {
  /** Token of the one watched device to act on. Absent acts on every one. */
  token?: string;
  /** Further entries for the same menu. */
  children?: ReactNode;
};

/**
 * Copies a live track into the map's drawing and data, where it can be edited
 * and exported; the feed goes on.
 */
export function useTrackingCopy(token?: string): () => Promise<void> {
  const dispatch = useDispatch();

  const askMergeMode = useDataMergeMode();

  return async () => {
    const mode = await askMergeMode();

    if (mode !== 'cancel') {
      dispatch(trackingActions.copyToDataViewer({ token, mode }));
    }
  };
}

/** The copying as an `Action` for a ⋮ menu, as occasional. */
export function useTrackingCopyAction(token?: string): ReactElement {
  const m = useMessages();

  const copy = useTrackingCopy(token);

  return (
    <Action
      icon={<MdShapeLine />}
      label={m?.general.copyTo({ tool: m?.tools.dataViewer })}
      onClick={() => {
        void copy();
      }}
      showFrom="never"
    />
  );
}

export function TrackingConvertMenu({ token, children }: Props): ReactElement {
  const copyAction = useTrackingCopyAction(token);

  return (
    <ResponsiveActions>
      {copyAction}

      {children}
    </ResponsiveActions>
  );
}
