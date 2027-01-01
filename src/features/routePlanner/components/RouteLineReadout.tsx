import { ProfileReadout } from '@features/elevationChart/components/ProfileReadout.js';
import { useColorizedValue } from '@features/elevationChart/hooks/useColorizedValue.js';
import type { ElevationChartTarget } from '@features/elevationChart/model/target.js';
import { projectOnProfile } from '@features/elevationChart/profilePoint.js';
import { isMapDragging } from '@features/map/maplibre/overlays/dragState.js';
import { MapTooltip } from '@features/map/maplibre/overlays/MapTooltip.js';
import { pointerFeatureAt } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { nearLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { LatLon } from '@shared/types/common.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { MapLayerMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect, useState } from 'react';
import { useRouteProfile } from '../hooks/useRouteProfile.js';
import { useRouteTimeAt } from '../hooks/useRouteTimeAt.js';
import {
  parseRouteLineId,
  ROUTE_GHOST_SOURCE,
  ROUTE_LINES_SOURCE,
} from '../mapSources.js';
import type { Alternative } from '../model/actions.js';

const TARGET: ElevationChartTarget = { type: 'route-planner' };

type Props = {
  alternative: Alternative;
  /** How far above the line the tooltip's arrow is, in pixels. */
  above: number;
};

/** The figures at the place on the active route hovered or tapped. */
export function RouteLineReadout({
  hitLayer,
  alternative,
  above,
}: Props & { hitLayer: string }): ReactElement | null {
  const map = useMap().current?.getMap();

  const activeIndex = useAppSelector(
    (state) => state.routePlanner.activeAlternativeIndex,
  );

  // Kept with no place once left, so the profile stays between hovers.
  const [spot, setSpot] = useState<{
    alternative: Alternative;
    at: LatLon | null;
  } | null>(null);

  useEffect(() => {
    if (!map) {
      return;
    }

    const clear = () =>
      setSpot((spot) => (spot?.at ? { ...spot, at: null } : spot));

    const handle = (e: MapLayerMouseEvent) => {
      // The pointer may be over a label on the map, or a feature over the line.
      const feature =
        isMapDragging() || e.originalEvent.target !== map.getCanvas()
          ? undefined
          : pointerFeatureAt(map, e.point);

      // The ghost of a point to add lies right over the line.
      const id =
        feature?.source === ROUTE_GHOST_SOURCE
          ? e.features?.[0]?.properties['id']
          : feature?.source === ROUTE_LINES_SOURCE
            ? feature.id
            : undefined;

      if (typeof id === 'string' && parseRouteLineId(id).alt === activeIndex) {
        setSpot({
          alternative,
          at: { lat: e.lngLat.lat, lon: e.lngLat.lng },
        });
      } else {
        clear();
      }
    };

    map.on('mousemove', hitLayer, handle);

    map.on('click', hitLayer, handle);

    map.on('mouseleave', hitLayer, clear);

    // A finger's tap leaves its place behind.
    map.on('touchstart', clear);

    return () => {
      map.off('mousemove', hitLayer, handle);

      map.off('click', hitLayer, handle);

      map.off('mouseleave', hitLayer, clear);

      map.off('touchstart', clear);
    };
  }, [map, hitLayer, alternative, activeIndex]);

  return spot?.alternative === alternative ? (
    <Readout at={spot.at} above={above} />
  ) : null;
}

/** Mounted from the route's first hover on, as it computes along all of it. */
function Readout({
  at,
  above,
}: Pick<Props, 'above'> & { at: LatLon | null }): ReactElement | null {
  const points = useRouteProfile(true);

  // The pointer may be on another copy of the world than the route's own.
  const point =
    at && points[0]
      ? projectOnProfile(points, at.lat, nearLon(at.lon, points[0].lon))
      : undefined;

  const colorized = useColorizedValue(
    point?.distance,
    points.at(-1)?.distance ?? 0,
    TARGET,
  );

  const timeAt = useRouteTimeAt(true);

  return (
    (point && (
      <MapTooltip
        lat={point.lat}
        lon={nearLon(point.lon, at!.lon)}
        above={above}
      >
        <ProfileReadout
          point={point}
          points={points}
          colorized={colorized}
          time={timeAt(point.distance)}
        />
      </MapTooltip>
    )) ??
    null
  );
}
