import { deleteFeature } from '@app/store/actions.js';
import {
  elevationChartClose,
  elevationChartOpen,
} from '@features/elevationChart/model/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaChartArea, FaPencilAlt, FaTrash } from 'react-icons/fa';
import { shallowEqual, useDispatch } from 'react-redux';
import { useRouteToDrawing } from '../hooks/useRouteToDrawing.js';
import { useRouteTransports } from '../hooks/useRouteTransports.js';
import { parseRouteLineId, routeLegOf, routePointOf } from '../mapSources.js';
import {
  routePlannerDelete,
  routePlannerSetActiveAlternativeIndex,
} from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { ChangeTransportItem } from './ChangeTransportItem.js';
import { ShapingMenuItem } from './ShapingMenuItem.js';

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
  const dispatch = useDispatch();

  const point = routePointOf(feature);

  const alternative =
    feature && routeLegOf(feature) !== undefined
      ? parseRouteLineId(feature.id).alt
      : undefined;

  const { active, charted, found } = useAppSelector(
    ({ routePlanner, elevationChart }) => ({
      active: routePlanner.activeAlternativeIndex === alternative,
      charted:
        elevationChart.target?.type === 'route-planner' &&
        routePlanner.activeAlternativeIndex === alternative,
      found:
        alternative !== undefined &&
        routePlanner.alternatives[alternative] !== undefined,
    }),
    shallowEqual,
  );

  const routeToDrawing = useRouteToDrawing();

  const transports = useRouteTransports(feature);

  const rpm = useRoutePlannerMessages();

  if (point === undefined && alternative === undefined) {
    return null;
  }

  // The chart and the conversion take the active alternative; activating it
  // again would drop its elevation line.
  const activate = () => {
    if (alternative !== undefined && !active) {
      dispatch(routePlannerSetActiveAlternativeIndex(alternative));
    }
  };

  const remove = (what: 'route' | 'point', action: UnknownAction) => {
    trackMatomo(['trackEvent', 'RoutePlanner', 'deleteHere', what]);

    dispatch(action);

    onAct();
  };

  if (point !== undefined) {
    return (
      <>
        <Dropdown.Header>
          <Text k="mapCtxMenu.about.point" />
        </Dropdown.Header>

        <ShapingMenuItem index={point} onAct={onAct} />

        <Dropdown.Item
          as="button"
          onClick={() =>
            remove('point', deleteFeature({ type: 'route-point', id: point }))
          }
        >
          <FaTrash />
          <MenuLabel>
            <Text k="general.delete" />
          </MenuLabel>
        </Dropdown.Item>

        <Dropdown.Divider />
      </>
    );
  }

  return (
    <>
      {transports.segment && (
        <>
          <Dropdown.Header>
            <Text m={rpm} k="transportScope.leg" />
          </Dropdown.Header>

          <ChangeTransportItem
            transport={transports.segment.transport}
            submenu="segmentTransport"
          />

          <Dropdown.Divider />
        </>
      )}

      <Dropdown.Header>
        <Text k="mapCtxMenu.about.route" />
      </Dropdown.Header>

      <ChangeTransportItem
        transport={transports.route}
        submenu="routeTransport"
      />

      {found && (
        <>
          <Dropdown.Item
            as="button"
            active={charted}
            onClick={() => {
              if (charted) {
                dispatch(elevationChartClose());
              } else {
                trackMatomo(['trackEvent', 'RoutePlanner', 'elevationHere']);

                activate();

                dispatch(elevationChartOpen({ type: 'route-planner' }));
              }

              onAct();
            }}
          >
            <FaChartArea />
            <MenuLabel>
              <Text k="general.elevationProfile" />
            </MenuLabel>
          </Dropdown.Item>

          <Dropdown.Item
            as="button"
            onClick={() => {
              trackMatomo(['trackEvent', 'RoutePlanner', 'convertHere']);

              activate();

              void routeToDrawing();

              onAct();
            }}
          >
            <FaPencilAlt />
            <MenuLabel>
              <Text k="general.convertToDrawing" />
            </MenuLabel>
          </Dropdown.Item>
        </>
      )}

      <Dropdown.Item
        as="button"
        onClick={() => remove('route', routePlannerDelete())}
      >
        <FaTrash className="text-danger" />
        <MenuLabel>
          <Text k="general.delete" />
        </MenuLabel>
      </Dropdown.Item>

      <Dropdown.Divider />
    </>
  );
}
