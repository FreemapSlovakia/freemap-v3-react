import { useMessages } from '@features/l10n/l10nInjector.js';
import type { SelectCallback } from '@restart/ui/types';
import {
  Action,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import type { ReactElement, ReactNode } from 'react';
import { FaPencilAlt, FaSearch } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useObjectsToDrawing } from '../hooks/useObjectsToDrawing.js';
import type { ObjectsResult } from '../model/actions.js';
import { objectsShowAsLookup } from '../model/actions.js';
import { useObjectsMessages } from '../translations/useObjectsMessages.js';

type Props = {
  /** The one object to act on. Absent acts on every visible object. */
  object?: ObjectsResult;
  /** Further `Action`s for the same menu — what the one object can do. */
  children?: ReactNode;
  onSelect?: SelectCallback;
  /** The menu's toggle, labelled; a ⋮ with a tooltip by default. */
  toggle?: ReactNode;
};

/**
 * What can be made of an object somewhere else — a drawing, loaded data, a
 * lookup. Shared by the object's panel and the tool's toolbar, so that acting on one object and
 * acting on all of them are the same gesture, and the next thing they can
 * become is added once.
 *
 * Acting on all of them hands them over for good, so it "converts"; one object
 * stays where it is, so it is copied. Both ask what to take along, and the
 * element's own geometry is offered there for a single object only: fetching it
 * for a whole screenful would be an OSM request per object.
 */
export function ObjectsConvertMenu({
  object,
  children,
  onSelect,
  toggle,
}: Props): ReactElement {
  const m = useMessages();

  const om = useObjectsMessages();

  const dispatch = useDispatch();

  const drawingLabel = object
    ? m?.general.copyToDrawing
    : m?.general.convertAllToDrawing;

  const convertToDrawingWithChoices = useObjectsToDrawing(object);

  return (
    <ResponsiveActions
      onSelect={onSelect}
      toggle={toggle}
      toggleLabel={toggle ? undefined : m?.general.actions}
    >
      <Action
        icon={<FaPencilAlt />}
        label={drawingLabel}
        onClick={convertToDrawingWithChoices}
        showFrom="never"
      />

      <Action
        icon={<FaSearch />}
        label={object ? om?.showAsLookup : om?.showAllAsLookup}
        onClick={() => {
          dispatch(objectsShowAsLookup({ id: object?.id }));
        }}
        showFrom="never"
      />

      {children}
    </ResponsiveActions>
  );
}
