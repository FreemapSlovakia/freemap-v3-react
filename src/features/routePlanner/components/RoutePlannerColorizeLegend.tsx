import { colorizeGeometrySource } from '@shared/colorizers/colorize.js';
import { ColorizeLegend } from '@shared/colorizers/components/ColorizeLegend.js';
import { colorizerNeedsSun, colorizers } from '@shared/colorizers/index.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Feature, LineString } from 'geojson';
import { useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { useAskDeparture } from '../hooks/useAskDeparture.js';
import { useRouteColorizeMode } from '../hooks/useRouteColorizeMode.js';
import { routePlannerSetColorizeLegend } from '../model/actions.js';
import { routeColorizeFeatures } from '../model/pathDetails.js';
import { routeSunSelector } from '../model/routeSun.js';
import { RouteDepartureControl } from './RouteDepartureControl.js';
import { RoutePlannerToggleButton } from './RoutePlannerToggleButton.js';

/**
 * The planned route's colorize legend, mounted beside the toolbars rather than
 * inside the route planner's own: the colored line stays on the map when that
 * tool is closed, and a key belongs with what it explains.
 */
export default function RoutePlannerColorizeLegend() {
  const dispatch = useDispatch();

  const askDeparture = useAskDeparture();

  const colorizeBy = useRouteColorizeMode();

  const colorizeLegend = useAppSelector(
    (state) => state.routePlannerSettings.colorizeLegend,
  );

  const renderGeojson = useAppSelector(
    (state) => state.routePlanner.renderGeojson,
  );

  const alternatives = useAppSelector(
    (state) => state.routePlanner.alternatives,
  );

  const activeAlternativeIndex = useAppSelector(
    (state) => state.routePlanner.activeAlternativeIndex,
  );

  const sun = useAppSelector(routeSunSelector);

  const departure = useAppSelector((state) => state.routePlanner.departure);

  const colorizeFeatures = useMemo<Feature<LineString>[]>(
    () =>
      routeColorizeFeatures(
        alternatives[activeAlternativeIndex],
        colorizeGeometrySource(
          colorizeBy && colorizers[colorizeBy],
          renderGeojson,
        ),
        sun?.details,
      ),
    [renderGeojson, colorizeBy, alternatives, activeAlternativeIndex, sun],
  );

  if (!colorizeLegend || !colorizeBy || !alternatives.length) {
    return null;
  }

  return (
    <ColorizeLegend
      mode={colorizeBy}
      control={<RoutePlannerToggleButton />}
      features={colorizeFeatures}
      missing={
        departure === null && colorizerNeedsSun(colorizeBy) ? (
          <RouteDepartureControl onTurnOn={askDeparture} />
        ) : undefined
      }
      onClose={() => dispatch(routePlannerSetColorizeLegend(false))}
    />
  );
}
