import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuGroupHeader } from '@shared/components/MenuGroupHeader.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaPencilAlt, FaSearch } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useObjectsToDrawing } from '../hooks/useObjectsToDrawing.js';
import { objectsShowAsLookup } from '../model/actions.js';
import { objectOf } from '../model/objectFeatures.js';
import { useObjectsMessages } from '../translations/useObjectsMessages.js';

type Props = {
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers on an object (POI). */
export function ObjectMenuItems({
  feature,
  onAct,
}: Props): ReactElement | null {
  const om = useObjectsMessages();

  const dispatch = useDispatch();

  const object = useAppSelector((state) =>
    objectOf(state.objects.objects, feature),
  );

  const copyToDrawing = useObjectsToDrawing(object);

  return object ? (
    <>
      <MenuGroupHeader>
        <Text k="mapCtxMenu.about.object" />
      </MenuGroupHeader>

      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo(['trackEvent', 'Objects', 'copyHere']);

          copyToDrawing();

          onAct();
        }}
      >
        <FaPencilAlt />
        <MenuLabel>
          <Text k="general.copyToDrawing" />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo(['trackEvent', 'Objects', 'lookupHere']);

          dispatch(objectsShowAsLookup({ id: object.id }));

          onAct();
        }}
      >
        <FaSearch />
        <MenuLabel>
          <Text m={om} k="showAsLookup" />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  ) : null;
}
