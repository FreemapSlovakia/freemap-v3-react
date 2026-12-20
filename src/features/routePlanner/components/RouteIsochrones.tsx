import { bandSlot } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection } from 'geojson';
import { type ReactElement, useMemo } from 'react';
import { ISOCHRONE_FILL_OPACITY, isochroneColor } from '../model/isochrones.js';

const ID = 'fm-route-isochrones';

/** How far the route's start reaches in equal steps of time or distance. */
export function RouteIsochrones({
  width,
  opacity,
}: {
  width: number;
  opacity: number;
}): ReactElement | null {
  const isochrones = useAppSelector((state) => state.routePlanner.isochrones);

  const data = useMemo(
    (): FeatureCollection | null =>
      isochrones && {
        type: 'FeatureCollection',
        features: isochrones.map((isochrone) => {
          const bucket = Number(isochrone.properties?.['bucket']);

          return {
            ...isochrone,
            properties: {
              color: isochroneColor(bucket, isochrones.length),
              // Only the outermost ring is filled; the inner ones would stack
              // their fills into an opaque blob.
              filled: bucket === isochrones.length - 1,
            },
          };
        }),
      },
    [isochrones],
  );

  useTerrainRestyle(ID, JSON.stringify([width, opacity]));

  return (
    data && (
      <Source id={ID} type="geojson" data={data}>
        <Layer
          id={`${ID}/fill`}
          type="fill"
          beforeId={bandSlot('route', 'areas')}
          filter={['get', 'filled']}
          paint={{
            'fill-color': ['get', 'color'],
            'fill-opacity': ISOCHRONE_FILL_OPACITY * opacity,
          }}
        />

        <Layer
          id={`${ID}/line`}
          type="line"
          beforeId={bandSlot('route', 'lines')}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': width,
            'line-opacity': opacity,
          }}
        />
      </Source>
    )
  );
}
