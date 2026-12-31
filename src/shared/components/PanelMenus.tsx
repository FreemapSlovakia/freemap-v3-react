import { useMessages } from '@features/l10n/l10nInjector.js';
import { useOpenInExternalAppMessages } from '@features/openInExternalApp/translations/useOpenInExternalAppMessages.js';
import type { SelectCallback } from '@restart/ui/types';
import {
  ActionItems,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import type { ReactElement, ReactNode } from 'react';
import { FaEllipsisV, FaExternalLinkAlt } from 'react-icons/fa';

/** A ⋮ menu's toggle, labelled like {@link OpenInMenu}'s. */
export function ActionsToggle(): ReactElement {
  const m = useMessages();

  return (
    <>
      <FaEllipsisV />
      <span>{m?.general.actions}</span>
    </>
  );
}

/**
 * A docked panel's "Open in…" items (`useObjectActions`', `usePlaceActions'`)
 * as a labelled menu of their own.
 */
export function OpenInMenu({
  items,
  onSelect,
}: {
  items: ReactNode;
  onSelect: SelectCallback;
}): ReactElement | null {
  const oeam = useOpenInExternalAppMessages();

  return items ? (
    <ResponsiveActions
      toggle={
        <>
          <FaExternalLinkAlt />
          <span>{oeam?.openIn}</span>
        </>
      }
      onSelect={onSelect}
    >
      <ActionItems>{items}</ActionItems>
    </ResponsiveActions>
  ) : null;
}
