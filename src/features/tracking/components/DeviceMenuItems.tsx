import { setActiveModal } from '@app/store/actions.js';
import {
  elevationChartClose,
  elevationChartOpen,
} from '@features/elevationChart/model/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuGroupHeader } from '@shared/components/MenuGroupHeader.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaChartArea, FaCrosshairs } from 'react-icons/fa';
import { FaPencil } from 'react-icons/fa6';
import { MdShapeLine } from 'react-icons/md';
import { useDispatch } from 'react-redux';
import { hasElevation } from '../chartTrack.js';
import { trackedDeviceOf } from '../mapSources.js';
import { trackingActions } from '../model/actions.js';
import { hasDrawableSegment } from '../tracks.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';
import { useTrackingCopy } from './TrackingConvertMenu.js';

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

  const m = useMessages();

  const track = useAppSelector((state) =>
    state.tracking.tracks.find((track) => track.token === token),
  );

  const charted = useAppSelector(
    ({ elevationChart: { target } }) =>
      target?.type === 'tracking' && target.token === token,
  );

  const copyable = useAppSelector(
    ({ tracking }) =>
      token !== undefined &&
      hasDrawableSegment(tracking.tracks, tracking.trackedDevices, token),
  );

  const copy = useTrackingCopy(token);

  return token === undefined ? null : (
    <>
      <MenuGroupHeader>
        <Text k="mapCtxMenu.about.device" />
      </MenuGroupHeader>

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

      {track && hasElevation(track.trackPoints) && (
        <Dropdown.Item
          as="button"
          active={charted}
          onClick={() => {
            if (!charted) {
              trackMatomo(['trackEvent', 'Tracking', 'elevationHere']);
            }

            dispatch(
              charted
                ? elevationChartClose()
                : elevationChartOpen({ type: 'tracking', token }),
            );

            onAct();
          }}
        >
          <FaChartArea />
          <MenuLabel>
            <Text k="general.elevationProfile" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo(['trackEvent', 'Tracking', 'modifyHere']);

          dispatch(setActiveModal({ type: 'tracking-watched', token }));

          onAct();
        }}
      >
        <FaPencil />
        <MenuLabel>
          <Text k="general.modify" />
        </MenuLabel>
      </Dropdown.Item>

      {copyable && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Tracking', 'copyHere']);

            void copy();

            onAct();
          }}
        >
          <MdShapeLine />
          <MenuLabel>
            {m?.general.copyTo({ tool: m.tools.dataViewer })}
          </MenuLabel>
        </Dropdown.Item>
      )}

      <Dropdown.Divider />
    </>
  );
}
