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
import { parseRouteLineId, routeLegOf, routePointOf } from '../mapSources.js';
import {
  routePlannerDelete,
  routePlannerSetActiveAlternativeIndex,
} from '../model/actions.js';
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

  // The points are of the active one.
  const alternative = useAppSelector((state) =>
    feature && routeLegOf(feature) !== undefined
      ? parseRouteLineId(feature.id).alt
      : point === undefined
        ? undefined
        : state.routePlanner.activeAlternativeIndex,
  );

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

  if (alternative === undefined) {
    return null;
  }

  // The chart and the conversion take the active alternative; activating it
  // again would drop its elevation line.
  const activate = () => {
    if (!active) {
      dispatch(routePlannerSetActiveAlternativeIndex(alternative));
    }
  };

  const remove = (what: 'route' | 'point', action: UnknownAction) => {
    trackMatomo(['trackEvent', 'RoutePlanner', 'deleteHere', what]);

    dispatch(action);

    onAct();
  };

  // Isochrones, or a route not found, are no more than their points.
  const route = point === undefined || found;

  return (
    <>
      {point !== undefined && (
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
      )}

      {route && (
        <>
          <Dropdown.Header>
            <Text k="mapCtxMenu.about.route" />
          </Dropdown.Header>

          {found && (
            <>
              <Dropdown.Item
                as="button"
                active={charted}
                onClick={() => {
                  if (charted) {
                    dispatch(elevationChartClose());
                  } else {
                    trackMatomo([
                      'trackEvent',
                      'RoutePlanner',
                      'elevationHere',
                    ]);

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
      )}
    </>
  );
}
