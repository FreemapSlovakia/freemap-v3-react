import { Text } from '@features/l10n/Text.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaRegDotCircle } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useShaping } from '../hooks/useShaping.js';
import { routePlannerSetShaping } from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

/** Makes the route's inner waypoint a shaping point or a real one again. */
export function ShapingMenuItem({
  index,
  onAct,
}: {
  index: number | undefined;
  onAct: () => void;
}): ReactElement | null {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const { shaping, shapeable } = useShaping(index);

  return index !== undefined && (shaping || shapeable) ? (
    <Dropdown.Item
      as="button"
      onClick={() => {
        if (!shaping) {
          trackMatomo(['trackEvent', 'RoutePlanner', 'shaping']);
        }

        dispatch(routePlannerSetShaping({ index, shaping: !shaping }));

        onAct();
      }}
    >
      <Checkbox value={shaping} />
      <FaRegDotCircle />
      <MenuLabel>
        <Text m={rpm} k="shaping.label" />
      </MenuLabel>
    </Dropdown.Item>
  ) : null;
}
