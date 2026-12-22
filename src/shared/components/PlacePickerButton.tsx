import { embedShowsSelector } from '@app/store/embedPolicy.js';
import { useSavedPlaces } from '@features/homeLocation/useSavedPlaces.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import {
  type FixConsumer,
  fixReady,
  requestFix,
  setFixRequest,
} from '@features/location/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement, ReactNode } from 'react';
import { Spinner } from 'react-bootstrap';
import { FaPlus, FaRegDotCircle } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { SplitButton } from './SplitButton.js';

type Props = {
  /** Which waiting-for-a-fix this button owns; see `locateOnceProcessor`. */
  consumer: FixConsumer;
  /** Starts the picking mode this panel uses. */
  onPick: () => void;
  label: ReactNode;
  icon: ReactNode;
  locateLabel: ReactNode;
  variant?: string;
  /** Run before either action — the panorama asks iOS for the magnetometer here. */
  onAct?: () => void;
};

/**
 * "Where does this go?", answered either by pointing at the map or by standing
 * somewhere. Pointing is under the button because it is the common case; the
 * GPS and the saved places are behind the caret.
 *
 * Owns the wait: a spinner while a fix is coming, and either half ends it —
 * picking because a fix landing mid-pick would place the thing itself, and the
 * menu item because a fix can fail to arrive with nothing dispatched to say so
 * (a bare timeout keeps trying), which would otherwise spin for ever.
 */
export function PlacePickerButton({
  consumer,
  onPick,
  label,
  icon,
  locateLabel,
  variant,
  onAct,
}: Props): ReactElement {
  const dispatch = useDispatch();

  const { places, choosePlace, addPlace } = useSavedPlaces();

  const m = useMessages();

  // Where the embedder hides "Find me", locating is no way here either.
  const locateShown = useAppSelector(embedShowsSelector('locateMe'));

  const awaitingFix = useAppSelector(
    (state) => state.location.fixRequest === consumer,
  );

  return (
    <SplitButton
      variant={variant}
      label={label}
      icon={awaitingFix ? <Spinner animation="border" size="sm" /> : icon}
      onClick={() => {
        onAct?.();

        dispatch(setFixRequest(null));

        onPick();
      }}
      items={[
        ...(locateShown
          ? [
              {
                icon: <FaRegDotCircle />,
                label: locateLabel,
                onSelect: () => {
                  onAct?.();

                  dispatch(
                    awaitingFix ? setFixRequest(null) : requestFix(consumer),
                  );
                },
              },
            ]
          : []),
        // Placed as a fix would be, which also ends any wait for one.
        // TODO locating that the wait turned on stays on.
        ...places.map((place) => ({
          icon: place.icon,
          label: place.label,
          onSelect: () => {
            const at = choosePlace(place.key, consumer);

            if (at) {
              onAct?.();

              dispatch(fixReady({ consumer, ...at }));
            }
          },
        })),
        // An embed has no signed-in visitor to save places for.
        ...(places.length === 0 && !window.fmEmbedded
          ? [{ icon: <FaPlus />, label: m?.main.addPlace, onSelect: addPlace }]
          : []),
      ]}
    />
  );
}
