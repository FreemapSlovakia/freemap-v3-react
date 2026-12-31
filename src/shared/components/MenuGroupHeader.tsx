import clsx from 'clsx';
import type { ReactElement, ReactNode } from 'react';
import { Dropdown } from 'react-bootstrap';
import classes from './MenuGroupHeader.module.css';

type Props = {
  /** Hidden while the menu has no other group. */
  hideAlone?: boolean;
  children: ReactNode;
};

/** What a menu's group of items is about. */
export function MenuGroupHeader({ hideAlone, children }: Props): ReactElement {
  return (
    <Dropdown.Header
      className={clsx(classes.header, hideAlone && classes.hideAlone)}
    >
      {children}
    </Dropdown.Header>
  );
}
