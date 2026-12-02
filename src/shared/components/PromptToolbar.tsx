import { useMessages } from '@features/l10n/l10nInjector.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useEscapeKbd } from '@shared/hooks/useEscapeKbd.js';
import { useScrollClasses } from '@shared/hooks/useScrollClasses.js';
import type { ReactElement, ReactNode } from 'react';
import { Button } from 'react-bootstrap';
import { FaCheck, FaTimes } from 'react-icons/fa';
import { useDispatch } from 'react-redux';

/**
 * The toolbar a map mode waiting on a click puts up in place of the selection's
 * own: what it is waiting for, and the way out of it.
 */
export function PromptToolbar({
  prompt,
  cancel,
  doneLabel,
  children,
}: {
  /** None where the mode's own controls say it. */
  prompt?: ReactNode;
  /** What leaves the mode; an action, so Escape's hint can tell it is the one. */
  cancel: UnknownAction;
  /** Labels the way out as finishing rather than cancelling: what the mode did stays. */
  doneLabel?: string;
  /** What the mode itself offers — a confirmation, say — before the way out. */
  children?: ReactNode;
}): ReactElement {
  const m = useMessages();

  const dispatch = useDispatch();

  const cancelKbd = useEscapeKbd(cancel);

  const sc = useScrollClasses('horizontal');

  return (
    <div className="fm-ib-scroller fm-ib-scroller-top" ref={sc}>
      <div />

      <Toolbar className="mt-2">
        {prompt && <span className="px-1">{prompt}</span>}

        {children}

        <LongPressTooltip
          priority={5}
          kbd={cancelKbd}
          label={doneLabel ?? m?.general.cancel}
        >
          {({ label, labelClassName, props }) => (
            <Button
              variant="secondary"
              onClick={() => dispatch(cancel)}
              {...props}
            >
              {doneLabel === undefined ? <FaTimes /> : <FaCheck />}
              <span className={labelClassName}> {label}</span>
            </Button>
          )}
        </LongPressTooltip>
      </Toolbar>
    </div>
  );
}
