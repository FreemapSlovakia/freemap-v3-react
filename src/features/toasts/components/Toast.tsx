import type { RootAction } from '@app/store/rootAction.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import {
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useState,
} from 'react';
import { Button, ButtonToolbar, CloseButton } from 'react-bootstrap';
import { LuAlarmClockOff } from 'react-icons/lu';
import type { ResolvedToast, ToastAction } from '../model/actions.js';
import classes from './Toast.module.css';

interface Props
  extends Pick<ResolvedToast, 'id' | 'style' | 'noClose' | 'pinned'> {
  actions: (Omit<ToastAction, 'nameKey'> & { name: string })[];
  onAction: (id: string, action?: RootAction | RootAction[]) => void;
  onClose: (id: string) => void;
  onTimeoutStop: (id: string) => void;
  onTimeoutRestart: (id: string) => void;
  onKeepOpen: (id: string) => void;
  message: ReactNode;
  timeout?: number;
  timeoutSince?: number;
  /** Already removed from the store; animates out, then calls `onLeft`. */
  leaving?: boolean;
  onLeft?: (id: string) => void;
}

export function Toast({
  message,
  actions,
  onAction,
  onClose,
  id,
  style,
  onTimeoutStop,
  onTimeoutRestart,
  onKeepOpen,
  noClose,
  pinned,
  timeout,
  timeoutSince,
  leaving,
  onLeft,
}: Props): ReactElement {
  const m = useMessages();

  const [elapsed, setElapsed] = useState(0);

  const [stopped, setStopped] = useState(false);

  // Re-added under the same id while leaving: starts over like a new toast.
  const [wasLeaving, setWasLeaving] = useState(leaving);

  if (leaving !== wasLeaving) {
    setWasLeaving(leaving);

    if (!leaving) {
      setStopped(false);
      setElapsed(0);
    }
  }

  const handlePointerEnter = () => {
    if (timeout === undefined || pinned || leaving) {
      return;
    }

    setStopped(true);
    setElapsed(0);
    onTimeoutStop(id);
  };

  const handlePointerLeave = () => {
    if (timeout === undefined || pinned || leaving) {
      return;
    }

    setStopped(false);
    onTimeoutRestart(id);
  };

  // A finger has no hover to pause the countdown with. This drops the countdown
  // for good — one way, so the button goes with the progress bar it sits on.
  const handleKeepOpen = (e: MouseEvent) => {
    e.stopPropagation();

    onKeepOpen(id);
  };

  const handleAlertDismiss = (e: MouseEvent) => {
    e.stopPropagation();

    onClose(id);
  };

  const defaultAction = actions.find(({ name }) => !name);

  const clickHandler =
    defaultAction && (() => onAction(id, defaultAction.action));

  const buttonActions = actions.filter(({ name }) => name);

  useEffect(() => {
    if (
      timeout === undefined ||
      timeoutSince === undefined ||
      stopped ||
      pinned
    ) {
      return;
    }

    const ref = window.setInterval(() => {
      setElapsed(Date.now() - timeoutSince);
    }, 25);

    return () => window.clearInterval(ref);
  }, [timeoutSince, stopped, timeout, pinned]);

  const variant = style ?? 'primary';

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: clicking anywhere on the toast is a pointer shortcut
    <div
      className={`position-relative bg-body bg-opacity-75 rounded ${classes.toast} ${leaving ? classes.leaving : ''}`}
      onAnimationEnd={(e) => {
        if (leaving && e.target === e.currentTarget) {
          onLeft?.(id);
        }
      }}
      style={{ '--fm-toast-accent': `var(--bs-${variant})` } as CSSProperties}
      onClick={clickHandler}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      inert={leaving}
    >
      {!noClose && (
        <LongPressTooltip label={m?.general.close}>
          {({ props }) => (
            <CloseButton
              className={`float-end ms-2 ${classes.corner}`}
              onClick={handleAlertDismiss}
              {...props}
            />
          )}
        </LongPressTooltip>
      )}

      <span className={classes.message}>{message}</span>

      {/* `gap` rather than a margin per button: the toolbar wraps, and a margin
          would indent whichever button starts the second row and leave the rows
          touching. */}
      {buttonActions.length > 0 && (
        <ButtonToolbar className="mt-2 gap-2">
          {buttonActions.map(
            ({ name, action, href, variant: buttonStyle }, i) => (
              <Button
                size="sm"
                key={i}
                variant={buttonStyle}
                // A link still dismisses: the toast has been acted on, and one
                // that survived an `intent://` hand-off would be waiting on return
                // to say something the user has already dealt with.
                href={href}
                onClick={() => onAction(id, action)}
              >
                {name}
              </Button>
            ),
          )}
        </ButtonToolbar>
      )}

      {timeout !== undefined && !pinned && (
        <div
          className={`d-flex align-items-center gap-2 mt-2 ${classes.countdown}`}
        >
          <div className={`flex-grow-1 ${classes.track}`}>
            <div
              className={classes.bar}
              style={{ width: `${((timeout - elapsed) / timeout) * 100}%` }}
            />
          </div>

          {/* Not where there is no ×: cancelling the countdown also exempts the
              toast from `cancelType` and the predicates, leaving no way out. */}
          {!noClose && (
            <LongPressTooltip label={m?.general.cancelAutoClose}>
              {({ props }) => (
                <button
                  type="button"
                  className={classes.iconButton}
                  onClick={handleKeepOpen}
                  {...props}
                >
                  <LuAlarmClockOff />
                </button>
              )}
            </LongPressTooltip>
          )}
        </div>
      )}
    </div>
  );
}
