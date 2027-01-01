import { type ReactElement, useState } from 'react';
import { Dropdown, type DropdownProps } from 'react-bootstrap';

/** On a `Dropdown.Item`: picking it leaves its `KeepOpenDropdown` open. */
export const KEEP_OPEN_PROPS = { 'data-keep-open': '' };

/** Whether an event comes from an item with {@link KEEP_OPEN_PROPS}. */
export function keepsOpen(event: { target: unknown } | undefined): boolean {
  return (
    event?.target instanceof Element &&
    event.target.closest('[data-keep-open]') !== null
  );
}

/** A `Dropdown` whose items may leave it open. */
export function KeepOpenDropdown(
  props: Omit<DropdownProps, 'show' | 'onToggle'>,
): ReactElement {
  const [show, setShow] = useState(false);

  return (
    <Dropdown
      {...props}
      show={show}
      onToggle={(nextShow, { source, originalEvent }) => {
        if (source !== 'select' || !keepsOpen(originalEvent)) {
          setShow(nextShow);
        }
      }}
    />
  );
}
