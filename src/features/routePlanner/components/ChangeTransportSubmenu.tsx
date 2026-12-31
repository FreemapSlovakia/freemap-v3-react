import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  type TransportType,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import type { ReactElement } from 'react';
import { FaRoute } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useRouteTransports } from '../hooks/useRouteTransports.js';
import {
  routePlannerChangeTransport,
  routePlannerSetTransportType,
} from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { TransportTypeItems } from './TransportTypeItems.js';

type Props = {
  of: 'route' | 'segment';
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** The map context menu's transports for the whole route or its segment. */
export function ChangeTransportSubmenu({
  of,
  feature,
  onAct,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const { route, segment } = useRouteTransports(feature);

  const mode = useAppSelector((state) => state.routePlanner.mode);

  const current = of === 'route' ? route : segment?.transport;

  const pick = (transport: TransportType) => {
    trackMatomo(['trackEvent', 'RoutePlanner', 'transportHere', of]);

    if (of === 'segment') {
      if (segment) {
        dispatch(
          routePlannerChangeTransport({
            transport,
            scope: { type: 'leg', leg: segment.leg },
          }),
        );
      }
    } else if (mode === 'route') {
      dispatch(
        routePlannerChangeTransport({ transport, scope: { type: 'route' } }),
      );
    } else {
      // Leaves a mode the picked transport doesn't have.
      dispatch(routePlannerSetTransportType(transport));
    }

    onAct();
  };

  return (
    <>
      <SubmenuHeader
        icon={current ? transportTypeDefs[current].icon : <FaRoute />}
        title={
          <>
            {of === 'route' ? (
              <Text k="mapCtxMenu.about.route" />
            ) : (
              <Text m={rpm} k="transportScope.leg" />
            )}
            {' – '}
            <Text m={rpm} k="transportTypeLabel" />
          </>
        }
      />

      <TransportTypeItems
        value={current}
        onPick={pick}
        premiumOnly={of === 'segment'}
      />
    </>
  );
}
