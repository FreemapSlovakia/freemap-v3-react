import type { LatLon } from '@shared/types/common.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { Feature, Point } from 'geojson';
import type { ReactElement } from 'react';
import { SLOTS } from './slots.js';
import { canHover } from './useSnappedCursor.js';

type Props = {
  /** The source's and the layer's; one dot may give way to another. */
  id: string;
  at: LatLon;
  /** Of the point it would be, shown half transparent. */
  color: string;
};

/** Marks where a click is about to snap to; not by touch, which has no hover. */
export function SnapDot({
  id,
  at: { lat, lon },
  color,
}: Props): ReactElement | null {
  if (!canHover()) {
    return null;
  }

  const data: Feature<Point> = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Point', coordinates: [lon, lat] },
  };

  return (
    <Source id={id} type="geojson" data={data}>
      <Layer
        id={id}
        type="circle"
        beforeId={SLOTS.points}
        paint={{
          'circle-radius': 7,
          'circle-pitch-scale': 'viewport',
          'circle-color': color,
          'circle-opacity': 0.5,
          'circle-stroke-color': 'rgba(255, 255, 255, 0.75)',
          'circle-stroke-width': 1,
        }}
      />
    </Source>
  );
}
