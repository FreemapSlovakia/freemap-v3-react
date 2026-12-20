import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { type ReactElement, useMemo } from 'react';
import type { Alternative } from '../model/actions.js';
import { routeMilestones } from '../model/milestones.js';

/** The marks along the route, by kilometre or percentage. */
export function RouteMilestones({
  alternative,
}: {
  alternative: Alternative | undefined;
}): ReactElement | null {
  const mode = useAppSelector((state) => state.routePlanner.milestones);

  const zoom = useAppSelector((state) => state.map.zoom);

  const data = useMemo(
    (): PointCollection => ({
      type: 'FeatureCollection',
      features: routeMilestones(alternative, mode, zoom).map(
        (milestone, i) => ({
          ...milestone,
          properties: {
            id: String(i),
            shape: 'none',
            labelMode: 'permanent',
            labelText: String(milestone.properties.label),
          },
        }),
      ),
    }),
    [alternative, mode, zoom],
  );

  return data.features.length > 0 ? (
    <PointsOverlay band="route" id="fm-route-milestones" data={data} />
  ) : null;
}
