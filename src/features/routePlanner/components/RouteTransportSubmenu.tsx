import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';
import { useSetRoutePoint } from '../hooks/useSetRoutePoint.js';
import { routePointOf } from '../mapSources.js';
import { routePlannerChangeTransport } from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { TransportTypeItems } from './TransportTypeItems.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/**
 * The map context menu's transports: one picked adds a point reached by it, and
 * the legs added later keep it.
 */
export function RouteTransportSubmenu({
  at,
  feature,
  onAct,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const setRoutePoint = useSetRoutePoint();

  const index = routePointOf(feature);

  const point = useAppSelector((state) =>
    index === undefined ? undefined : state.routePlanner.points[index],
  );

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

          setRoutePoint('finish', point ?? at);

          onAct();
        }}
      />
    </>
  );
}
