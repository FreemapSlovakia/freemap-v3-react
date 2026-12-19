import { NO_DATA_COLOR, NO_DATA_OPACITY } from '@shared/colorizers/colorize.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import type { ReactElement } from 'react';
import { SLOTS } from './slots.js';
import { useTerrainRestyle } from './terrainRestyle.js';

/** The stretches a colorizer has no value for, beside its `ColorizedRunLayer`s. */
export function ColorizedNoDataLayer({
  id,
  data,
  width,
  opacity,
}: {
  id: string;
  data: FeatureCollection;
  width: number | ExpressionSpecification;
  opacity: number;
}): ReactElement {
  useTerrainRestyle(id, JSON.stringify([width, opacity]));

  return (
    <Source id={id} type="geojson" data={data}>
      <Layer
        id={id}
        type="line"
        beforeId={SLOTS.lines}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': NO_DATA_COLOR,
          'line-width': width,
          'line-opacity': NO_DATA_OPACITY * opacity,
        }}
      />
    </Source>
  );
}
