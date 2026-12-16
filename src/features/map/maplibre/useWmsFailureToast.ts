import { useMessages } from '@features/l10n/l10nInjector.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { mapEntryOf } from '@features/mapLibrary/model/selectors.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { layerName } from '@shared/layerName.js';
import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import type { DrawnLayer } from './drawnLayers.js';
import { onTileOutcome } from './tileOutcomes.js';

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
  const m = useMessages();

  const dispatch = useDispatch();

  const latest = useRef({ mapById, m });

  // Each drawn WMS layer's stop, by its id: kept while other maps come and go,
  // or what it knows of its server would be lost.
  const watches = useRef(new Map<string, () => void>());

  useEffect(() => {
    latest.current = { mapById, m };
  }, [mapById, m]);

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
        // Offline, it says nothing about the server.
        if (!navigator.onLine) {
          return;
        }

        const { mapById, m } = latest.current;

        dispatch(
          toastsAdd({
            // Per map, so its notice is replaced rather than stacked.
            id: `wms-${type}`,
            style: 'warning',
            timeout: 5000,
            messageKey: 'mapLayers.serverNotResponding',
            messageParams: {
              name:
                layerName(mapEntryOf(mapById[type]) ?? { type }, m) ??
                `{${type}}`,
            },
          }),
        );
      });

      watches.current.set(id, stop);
    }
  }, [layers, dispatch]);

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
