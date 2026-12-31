import { deleteFeature } from '@app/store/actions.js';
import {
  elevationChartClose,
  elevationChartOpen,
} from '@features/elevationChart/model/actions.js';
import { Text } from '@features/l10n/Text.js';
import type { MapFeature } from '@features/map/mapController.js';
import { MenuGroupHeader } from '@shared/components/MenuGroupHeader.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaChartArea, FaPencilAlt, FaTrash } from 'react-icons/fa';
import { shallowEqual, useDispatch } from 'react-redux';
import { useRouteToDrawing } from '../hooks/useRouteToDrawing.js';
import { parseRouteLineId, routeLegOf, routePointOf } from '../mapSources.js';
import {
  routePlannerDelete,
  routePlannerSetActiveAlternativeIndex,
} from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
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
  const rpm = useRoutePlannerMessages();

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

  return (
    <>
      <MenuGroupHeader>
        <Text
          k={`mapCtxMenu.about.${point === undefined ? 'route' : 'point'}`}
        />
      </MenuGroupHeader>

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

      <ShapingMenuItem index={point} onAct={onAct} />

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
