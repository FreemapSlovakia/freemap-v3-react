import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { useEffect, useRef } from 'react';
import type { DrawnLayer } from './drawnLayers.js';
import { onTileOutcome } from './tileOutcomes.js';
import { useServerFailureToast } from './useServerFailureToast.js';

// A tile arriving this soon after a failed one means the server is up.
const GRACE_MS = 2000;

// So does one that arrived this long before it: a tile that times out fails
// long after the view's others came.
const RECENT_MS = 60_000;

/** Tells `onFailure` when the layer's tiles fail and none arrives. */
function watchTiles(id: string, onFailure: () => void): () => void {
  let timer: number | undefined;

  let lastOk = Number.NEGATIVE_INFINITY;

  const cancel = () => {
    window.clearTimeout(timer);

    timer = undefined;
  };

  const unsubscribe = onTileOutcome(id, (ok) => {
    if (ok) {
      lastOk = Date.now();

      cancel();
    } else if (timer === undefined && Date.now() - lastOk >= RECENT_MS) {
      timer = window.setTimeout(() => {
        timer = undefined;

        onFailure();
      }, GRACE_MS);
    }
  });

  return () => {
    cancel();

    unsubscribe();
  };
}

/** Says so when a WMS map's server gives no tiles. */
export function useWmsFailureToast(
  layers: DrawnLayer[],
  mapById: Readonly<Record<string, MapRef>>,
): void {
  const tellFailure = useServerFailureToast(mapById);

  // Each drawn WMS layer's stop, by its id: kept while other maps come and go,
  // or what it knows of its server would be lost.
  const watches = useRef(new Map<string, () => void>());

  useEffect(() => {
    const types = new Map(
      layers.flatMap((layer): [string, string][] =>
        layer.kind === 'raster' && layer.wms !== undefined
          ? [[layer.id, layer.wms]]
          : [],
      ),
    );

    for (const [id, stop] of watches.current) {
      if (!types.has(id)) {
        stop();

        watches.current.delete(id);
      }
    }

    for (const [id, type] of types) {
      if (watches.current.has(id)) {
        continue;
      }

      const stop = watchTiles(id, () => {
        tellFailure(type);
      });

      watches.current.set(id, stop);
    }
  }, [layers, tellFailure]);

  useEffect(() => {
    const all = watches.current;

    return () => {
      for (const stop of all.values()) {
        stop();
      }

      all.clear();
    };
  }, []);
}
