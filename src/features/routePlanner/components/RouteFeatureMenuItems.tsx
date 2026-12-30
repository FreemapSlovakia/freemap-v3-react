import { deleteFeature } from '@app/store/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaTrash } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { routeLegOf, routePointOf } from '../mapSources.js';
import { routePlannerDelete } from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

type Props = {
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers on the route while not planning. */
export function RouteFeatureMenuItems({
  feature,
  onAct,
}: Props): ReactElement | null {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const point = routePointOf(feature);

  if (point === undefined && routeLegOf(feature) === undefined) {
    return null;
  }

  return (
    <>
      <Dropdown.Item
        as="button"
        onClick={() => {
          trackMatomo([
            'trackEvent',
            'RoutePlanner',
            'deleteHere',
            point === undefined ? 'route' : 'point',
          ]);

          dispatch(
            point === undefined
              ? routePlannerDelete()
              : deleteFeature({ type: 'route-point', id: point }),
          );

          onAct();
        }}
      >
        <FaTrash className={point === undefined ? 'text-danger' : undefined} />
        <MenuLabel>
          <Text
            m={rpm}
            k={
              point === undefined ? 'menu.deleteRoute' : 'menu.deleteRoutePoint'
            }
          />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  );
}
