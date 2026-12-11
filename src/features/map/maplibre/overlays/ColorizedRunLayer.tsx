import type { ColorizedRun } from '@shared/colorizers/colorizedRuns.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { ReactElement } from 'react';
import { SLOTS } from './slots.js';
import { useTerrainRestyle } from './terrainRestyle.js';

/**
 * A colorized run, a source and layer of its own: `line-gradient` is one per
 * layer, measured along each line by `line-progress`.
 */
export function ColorizedRunLayer({
  id,
  run,
  width,
  opacity,
}: {
  id: string;
  run: ColorizedRun;
  width: number;
  opacity: number;
}): ReactElement {
  useTerrainRestyle(id, JSON.stringify([width, opacity]));

  return (
    <Source id={id} type="geojson" data={run.line} lineMetrics>
      <Layer
        id={id}
        type="line"
        beforeId={SLOTS.lines}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-gradient': run.gradient,
          'line-width': width,
          'line-opacity': opacity,
        }}
      />
    </Source>
  );
}
