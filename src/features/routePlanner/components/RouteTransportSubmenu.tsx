import { Text } from '@features/l10n/Text.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';
import { useSetRoutePoint } from '../hooks/useSetRoutePoint.js';
import { routePlannerChangeTransport } from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { TransportTypeItems } from './TransportTypeItems.js';

type Props = {
  at: LatLon;
  /** The route point the menu is for, by its index. */
  point: number | undefined;
  onAct: () => void;
};

/**
 * The map context menu's transports: one picked adds a point reached by it, and
 * the legs added later keep it.
 */
export function RouteTransportSubmenu({
  at,
  point,
  onAct,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const setRoutePoint = useSetRoutePoint();

  const points = useAppSelector((state) => state.routePlanner.points);

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  return (
    <>
      <SubmenuHeader
        icon={transportTypeDefs[transportType].icon}
        title={<Text m={rpm} k="menu.addPointBy" />}
      />

      <TransportTypeItems
        value={transportType}
        onPick={(transport) => {
          trackMatomo(['trackEvent', 'RoutePlanner', 'transportScope', 'next']);

          dispatch(
            routePlannerChangeTransport({ transport, scope: { type: 'next' } }),
          );

          setRoutePoint(
            'finish',
            (point === undefined ? undefined : points[point]) ?? at,
          );

          onAct();
        }}
      />
    </>
  );
}
