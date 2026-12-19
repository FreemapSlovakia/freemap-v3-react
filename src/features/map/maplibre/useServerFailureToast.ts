import { useMessages } from '@features/l10n/l10nInjector.js';
import type { MapRef } from '@features/mapLibrary/model/selectors.js';
import { mapEntryOf } from '@features/mapLibrary/model/selectors.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { layerName } from '@shared/layerName.js';
import { useCallback, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';

/**
 * Gives a stable function saying that a map's server gives nothing, by the
 * map's type; `false` where it says nothing, being offline.
 */
export function useServerFailureToast(
  mapById: Readonly<Record<string, MapRef>>,
): (type: string) => boolean {
  const m = useMessages();

  const dispatch = useDispatch();

  const latest = useRef({ mapById, m });

  useEffect(() => {
    latest.current = { mapById, m };
  }, [mapById, m]);

  return useCallback(
    (type) => {
      // Offline, it says nothing about the server.
      if (!navigator.onLine) {
        return false;
      }

      const { mapById, m } = latest.current;

      dispatch(
        toastsAdd({
          // Per map, so its notice is replaced rather than stacked.
          id: `server-${type}`,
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

      return true;
    },
    [dispatch],
  );
}
