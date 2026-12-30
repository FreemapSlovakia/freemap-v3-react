import { deleteFeature } from '@app/store/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { ClickKbd } from '@shared/components/ClickKbd.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { RouteEndpointItems } from '@shared/components/RouteEndpointItems.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import {
  FaChevronRight,
  FaPlay,
  FaRegStopCircle,
  FaRoute,
  FaTrash,
} from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useSetRoutePoint } from '../hooks/useSetRoutePoint.js';
import { type PickMode, routePlannerSetPickMode } from '../model/actions.js';
import {
  directLegsSelector,
  isStartOnly,
  multimodalEditingSelector,
} from '../model/reducer.js';
import { ROUTE_POINTS_SOURCE } from '../pointsSource.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

/** The route point this map feature is, by its index. */
export const routePointOf = (
  feature: MapFeature | undefined,
): number | undefined =>
  feature?.source === ROUTE_POINTS_SOURCE ? Number(feature.id) : undefined;

type Props = {
  at: LatLon;
  /** The route point the menu is for, by its index. */
  point: number | undefined;
  onAct: () => void;
};

/** What the map's context menu offers while a route is being planned. */
export function RoutePlanMenuItems({
  at,
  point: index,
  onAct,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const setRoutePoint = useSetRoutePoint();

  const points = useAppSelector((state) => state.routePlanner.points);

  const pickMode = useAppSelector((state) => state.routePlanner.pickMode);

  const finishOnly = useAppSelector((state) => state.routePlanner.finishOnly);

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const onlyStart = useAppSelector((state) => isStartOnly(state.routePlanner));

  const directLegs = useAppSelector(directLegsSelector);

  const multimodal = useAppSelector(multimodalEditingSelector);

  const point = index === undefined ? undefined : points[index];

  const hasStart = points.length > 0 && !finishOnly;

  if (!hasStart && !onlyStart && !point) {
    return <RouteEndpointItems {...at} onAct={onAct} />;
  }

  const set = (end: PickMode, straight?: boolean) => {
    setRoutePoint(end, point ?? at, straight);

    onAct();
  };

  // Not on the finish, which the new leg would start from.
  const extendable = hasStart && !onlyStart && index !== points.length - 1;

  // On the finish it only stops the picking.
  const endable =
    extendable ||
    (hasStart && !onlyStart && points.length > 1 && pickMode !== null);

  return (
    <>
      {extendable && (
        <Dropdown.Item as="button" onClick={() => set('finish')}>
          {transportTypeDefs[transportType].icon}
          <MenuLabel>
            <Text m={rpm} k="menu.addPoint" />
          </MenuLabel>
          {point && (
            <MenuGutter>
              <ClickKbd ctrl />
            </MenuGutter>
          )}
        </Dropdown.Item>
      )}

      {extendable && directLegs && (
        <Dropdown.Item as="button" onClick={() => set('finish', true)}>
          {transportTypeDefs.manual.icon}
          <MenuLabel>
            <Text m={rpm} k="menu.straightLine" />
          </MenuLabel>
          <MenuGutter>
            <ClickKbd ctrl={Boolean(point)} shift />
          </MenuGutter>
        </Dropdown.Item>
      )}

      {extendable && multimodal && (
        <Dropdown.Item as="button" eventKey="submenu-transport">
          <FaRoute />
          <MenuLabel>
            <Text m={rpm} k="menu.addPointBy" />
          </MenuLabel>
          <MenuGutter>
            <FaChevronRight />
          </MenuGutter>
        </Dropdown.Item>
      )}

      {endable && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'RoutePlanner', 'endHere']);

            if (extendable) {
              setRoutePoint('finish', point ?? at);
            }

            dispatch(routePlannerSetPickMode(null));

            onAct();
          }}
        >
          <FaRegStopCircle />
          <MenuLabel>
            <Text m={rpm} k="menu.end" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {onlyStart && !point && (
        <Dropdown.Item as="button" onClick={() => set('start')}>
          <FaPlay color="#32CD32" />
          <MenuLabel>
            <Text m={rpm} k="menu.setStart" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {point && index !== undefined && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            dispatch(deleteFeature({ type: 'route-point', id: index }));

            if (points.length === 1) {
              dispatch(routePlannerSetPickMode('start'));
            }

            onAct();
          }}
        >
          <FaTrash />
          <MenuLabel>
            <Text m={rpm} k="menu.deletePoint" />
          </MenuLabel>
        </Dropdown.Item>
      )}
    </>
  );
}
