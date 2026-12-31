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
  FaMapMarkerAlt,
  FaPlay,
  FaRegStopCircle,
  FaRoute,
  FaTrash,
} from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import {
  useContinueRoute,
  useSetRoutePoint,
} from '../hooks/useSetRoutePoint.js';
import { routeLegOf, routePointOf } from '../mapSources.js';
import {
  routePlannerAddPoint,
  routePlannerSetPickMode,
} from '../model/actions.js';
import {
  directLegsSelector,
  isStartOnly,
  multimodalEditingSelector,
} from '../model/reducer.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { ShapingMenuItem } from './ShapingMenuItem.js';

type Props = {
  at: LatLon;
  /** The feature the menu was opened on. */
  feature: MapFeature | undefined;
  onAct: () => void;
};

/** What the map's context menu offers while a route is being planned. */
export function RoutePlanMenuItems({
  at,
  feature,
  onAct,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const dispatch = useDispatch();

  const setRoutePoint = useSetRoutePoint();

  const continueRoute = useContinueRoute();

  const points = useAppSelector((state) => state.routePlanner.points);

  const mode = useAppSelector((state) => state.routePlanner.mode);

  const pickMode = useAppSelector((state) => state.routePlanner.pickMode);

  const finishOnly = useAppSelector((state) => state.routePlanner.finishOnly);

  const transportType = useAppSelector(
    (state) => state.routePlanner.transportType,
  );

  const onlyStart = useAppSelector((state) => isStartOnly(state.routePlanner));

  const directLegs = useAppSelector(directLegsSelector);

  const multimodal = useAppSelector(multimodalEditingSelector);

  const index = routePointOf(feature);

  const leg = routeLegOf(feature);

  const point = index === undefined ? undefined : points[index];

  const hasStart = points.length > 0 && !finishOnly;

  if (!hasStart && !onlyStart && !point) {
    return <RouteEndpointItems {...at} onAct={onAct} />;
  }

  const extend = (straight?: boolean) => {
    continueRoute(point ?? at, straight);

    onAct();
  };

  // Not on the finish, which the new leg would start from.
  const extendable = hasStart && !onlyStart && index !== points.length - 1;

  // On the finish it only stops the picking.
  const endable =
    pickMode !== null &&
    (extendable || (hasStart && !onlyStart && points.length > 1));

  return (
    <>
      {leg !== undefined && !onlyStart && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'RoutePlanner', 'insertHere']);

            dispatch(
              routePlannerAddPoint({
                // As dragging the line there would add it.
                point: { ...at, ...(mode === 'route' && { shaping: true }) },
                position: leg,
              }),
            );

            onAct();
          }}
        >
          <FaMapMarkerAlt />
          <MenuLabel>
            <Text m={rpm} k="menu.insertPoint" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {extendable && (
        <Dropdown.Item as="button" onClick={() => extend()}>
          {transportTypeDefs[transportType].icon}
          <MenuLabel>
            <Text m={rpm} k="menu.addPoint" />
          </MenuLabel>
          {point && pickMode && (
            <MenuGutter>
              <ClickKbd ctrl />
            </MenuGutter>
          )}
        </Dropdown.Item>
      )}

      {extendable && directLegs && (
        <Dropdown.Item as="button" onClick={() => extend(true)}>
          {transportTypeDefs.manual.icon}
          <MenuLabel>
            <Text m={rpm} k="menu.straightLine" />
          </MenuLabel>
          {pickMode && (
            <MenuGutter>
              <ClickKbd ctrl={Boolean(point)} shift />
            </MenuGutter>
          )}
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
              continueRoute(point ?? at);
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
        <Dropdown.Item
          as="button"
          onClick={() => {
            setRoutePoint('start', at);

            onAct();
          }}
        >
          <FaPlay color="#32CD32" />
          <MenuLabel>
            <Text m={rpm} k="menu.setStart" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      <ShapingMenuItem index={index} onAct={onAct} />

      {point && index !== undefined && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            dispatch(deleteFeature({ type: 'route-point', id: index }));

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
