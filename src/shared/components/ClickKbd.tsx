import type { ReactElement } from 'react';
import { PiMouseLeftClickFill } from 'react-icons/pi';

const isMac = /Mac/.test(navigator.platform);

type Props = {
  /** Ctrl, or Cmd on a Mac, where Ctrl+click is a right click. */
  ctrl?: boolean;
  shift?: boolean;
};

/** A click with modifier keys, as a shortcut hint. */
export function ClickKbd({ ctrl, shift }: Props): ReactElement {
  return (
    <kbd>
      {ctrl && (isMac ? '⌘' : 'Ctrl ')}
      {shift && '⇧'}
      <PiMouseLeftClickFill />
    </kbd>
  );
}
