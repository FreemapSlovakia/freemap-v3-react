import { circlePolygon } from '@features/location/model/locationFeatures.js';
import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { ViewpointElevation } from '@shared/components/ViewpointElevation.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection, Polygon } from 'geojson';
import { type ReactElement, useMemo, useState } from 'react';
import { FaEye } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { viewshedMoveViewpoint } from '../model/actions.js';
import {
  viewshedAtRenderedViewpointSelector,
  viewshedGrantsSelector,
  viewshedOutdatedSelector,
} from '../model/selectors.js';

const SOURCE = 'fm-viewshed-rings';

const GHOST_OPACITY = 0.45;

/**
 * `ViewshedLayer`'s rings and eye on the MapLibre map; the image itself is
 * among the maps (`drawnLayers`).
 */
export function MaplibreViewshedLayer(): ReactElement | null {
  const dispatch = useDispatch();

  const viewpoint = useAppSelector((state) => state.viewshed.viewpoint);

  const render = useAppSelector((state) => state.viewshed.render);

  const color = useAppSelector((state) => state.viewshedSettings.color);

  const grants = useAppSelector(viewshedGrantsSelector);

  const outdated = useAppSelector(viewshedOutdatedSelector);

  const atRenderedViewpoint = useAppSelector(
    viewshedAtRenderedViewpointSelector,
  );

  const [dragging, setDragging] = useState(false);

  // The service answers the elevation of the place it looked from, not of
  // wherever the pin has since been dragged.
  const eyeElevation = atRenderedViewpoint
    ? (render?.eyeElevation ?? null)
    : null;

  // Where the overlay was drawn from, while the pin is elsewhere, with the
  // ring it actually looked out to.
  const ghost = (dragging || !atRenderedViewpoint) && render ? render : null;

  const rings = useMemo(
    (): FeatureCollection<Polygon, { ghost: boolean }> => ({
      type: 'FeatureCollection',
      features: [
        ...(viewpoint
          ? [
              {
                type: 'Feature' as const,
                geometry: circlePolygon(viewpoint, grants.radiusKm * 1000),
                properties: { ghost: false },
              },
            ]
          : []),
        ...(ghost
          ? [
              {
                type: 'Feature' as const,
                geometry: circlePolygon(ghost.viewpoint, ghost.radiusKm * 1000),
                properties: { ghost: true },
              },
            ]
          : []),
      ],
    }),
    [viewpoint, grants.radiusKm, ghost],
  );

  return (
    <>
      <Source id={SOURCE} type="geojson" data={rings}>
        {/* How far the next render will look, dashed while it is a promise
            rather than the edge of what is drawn. */}
        <Layer
          id={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={['!=', ['get', 'ghost'], true]}
          paint={{
            'line-color': color,
            'line-width': 1.5,
            ...(outdated && { 'line-dasharray': [3.33, 3.33] }),
          }}
        />

        <Layer
          id={`${SOURCE}/ghost`}
          type="line"
          beforeId={SLOTS.lines}
          filter={['==', ['get', 'ghost'], true]}
          paint={{
            'line-color': color,
            'line-width': 1.5,
            'line-opacity': GHOST_OPACITY,
          }}
        />
      </Source>

      {ghost && (
        <MapPin
          lat={ghost.viewpoint.lat}
          lon={ghost.viewpoint.lon}
          opacity={GHOST_OPACITY}
          icon={{ color, faIcon: <FaEye /> }}
          tooltip={<ViewpointElevation elevation={ghost.eyeElevation} />}
        />
      )}

      {/* Dragging stages the next place; Update renders it. */}
      {viewpoint && (
        <MapPin
          lat={viewpoint.lat}
          lon={viewpoint.lon}
          zIndex={1}
          icon={{ color, faIcon: <FaEye /> }}
          tooltip={
            eyeElevation === null ? undefined : (
              <ViewpointElevation elevation={eyeElevation} />
            )
          }
          onDragStart={() => setDragging(true)}
          onDragEnd={(at) => {
            setDragging(false);

            dispatch(viewshedMoveViewpoint(at));
          }}
        />
      )}
    </>
  );
}
