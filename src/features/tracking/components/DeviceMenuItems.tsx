import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaCrosshairs } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { trackedDeviceOf } from '../mapSources.js';
import { trackingActions } from '../model/actions.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';

type Props = {
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers on a tracked device. */
export function DeviceMenuItems({
  feature,
  onAct,
}: Props): ReactElement | null {
  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const token = trackedDeviceOf(feature);

  const following = useAppSelector(
    (state) => token !== undefined && state.map.followedDevice === token,
  );

  return token === undefined ? null : (
    <>
      <Dropdown.Item
        as="button"
        active={following}
        onClick={() => {
          if (!following) {
            trackMatomo(['trackEvent', 'Tracking', 'follow']);
          }

          dispatch(trackingActions.follow(following ? null : token));

          onAct();
        }}
      >
        <FaCrosshairs />
        <MenuLabel>
          <Text m={tm} k="follow" />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  );
}
