import { useOverlayInteraction } from '@features/map/maplibre/overlays/overlayInteraction.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { SELECTION_COLOR } from '@shared/halo.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection, Point } from 'geojson';
import { type ReactElement, useMemo } from 'react';
import type { JoinEnd } from '../hooks/useTrackJoin.js';
import type { LineEnd } from '../joinTracks.js';

const SOURCE = 'fm-data-viewer-join-ends';

const LAYER = `${SOURCE}/circles`;

type Props = {
  ends: JoinEnd[];
  onEnd: (featureIndex: number, end: LineEnd | undefined) => void;
};

/** Armed from an end vertex, the ends of the other lines, one to be clicked. */
export function JoinEnds({ ends, onEnd }: Props): ReactElement {
  const data = useMemo(
    (): FeatureCollection<Point, { id: string }> => ({
      type: 'FeatureCollection',
      features: ends.map(({ featureIndex, end, position }) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: position },
        properties: { id: `${featureIndex}:${end ?? ''}` },
      })),
    }),
    [ends],
  );

  useOverlayInteraction({
    layers: [LAYER],
    source: SOURCE,
    hoverable: false,
    clickable: true,
    onClick: (id) => {
      const [index, end] = id.split(':');

      onEnd(Number(index), end ? (end as LineEnd) : undefined);
    },
  });

  return (
    <Source id={SOURCE} type="geojson" data={data} promoteId="id">
      <Layer
        id={LAYER}
        type="circle"
        beforeId={SLOTS.points}
        paint={{
          'circle-radius': 8,
          'circle-color': SELECTION_COLOR,
          'circle-stroke-color': 'rgba(255, 255, 255, 0.75)',
          'circle-stroke-width': 1,
          'circle-pitch-scale': 'viewport',
        }}
      />
    </Source>
  );
}
