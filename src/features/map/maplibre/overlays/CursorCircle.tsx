import { circlePolygon } from '@features/location/model/locationFeatures.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import type { LatLon } from '@shared/types/common.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { Feature, Polygon } from 'geojson';
import type { MapMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { hitsInteractiveOverlay } from './overlayInteraction.js';
import { SLOTS } from './slots.js';

type Props = {
  id: string;
  /** In metres. */
  radius: number;
};

/** A circle following the mouse over the map: what a click there will take in. */
export function CursorCircle({ id, radius }: Props): ReactElement | null {
  const map = useMap().current?.getMap();

  const [at, setAt] = useState<LatLon>();

  useEffect(() => {
    if (!map) {
      return;
    }

    // Not over a marker or a feature, whose click isn't the map's.
    const onMove = ({ lngLat, point, originalEvent }: MapMouseEvent) =>
      setAt(
        isEventOnMap(originalEvent) && !hitsInteractiveOverlay(map, point)
          ? { lat: lngLat.lat, lon: lngLat.lng }
          : undefined,
      );

    const onOut = () => setAt(undefined);

    map.on('mousemove', onMove);

    map.on('mouseout', onOut);

    return () => {
      map.off('mousemove', onMove);

      map.off('mouseout', onOut);
    };
  }, [map]);

  const data = useMemo(
    (): Feature<Polygon> | undefined =>
      at && {
        type: 'Feature',
        properties: {},
        geometry: circlePolygon(at, radius),
      },
    [at, radius],
  );

  return data ? (
    <Source id={id} type="geojson" data={data}>
      <Layer
        id={id}
        type="fill"
        beforeId={SLOTS.lines}
        paint={{ 'fill-color': '#3388ff', 'fill-opacity': 0.2 }}
      />
    </Source>
  ) : null;
}
