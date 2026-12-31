import { Text } from '@features/l10n/Text.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import {
  type TransportType,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaChevronRight, FaRoute } from 'react-icons/fa';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

type Props = {
  /** The current one; none where the segments differ. */
  transport: TransportType | undefined;
  submenu: 'routeTransport' | 'segmentTransport';
};

/** Opens the transports to change the route or its segment to. */
export function ChangeTransportItem({
  transport,
  submenu,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  return (
    <Dropdown.Item as="button" eventKey={`submenu-${submenu}`}>
      {transport ? transportTypeDefs[transport].icon : <FaRoute />}
      <MenuLabel>
        <Text m={rpm} k="transportTypeLabel" />
      </MenuLabel>
      <MenuGutter>
        <FaChevronRight />
      </MenuGutter>
    </Dropdown.Item>
  );
}
