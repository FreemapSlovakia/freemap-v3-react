import type { RootState } from '@app/store/store.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import type { Dispatch } from 'redux';

const RELIEF_ORIGIN = 'https://relief.sk';

/**
 * Answers each `{ type: 'freemap:ready' }` of the opened relief.sk window (a
 * reload asks again) with `{ type: 'freemap:features', geojson }`: everything
 * on the map but photos, as it is at the time of asking.
 */
export function handMapFeaturesToReliefSk(
  target: Window,
  getState: () => RootState,
  dispatch: Dispatch,
): void {
  window.addEventListener(
    'message',
    async (e) => {
      if (
        e.source !== target ||
        e.origin !== RELIEF_ORIGIN ||
        e.data?.type !== 'freemap:ready'
      ) {
        return;
      }

      try {
        const { buildExportFeatureCollection } = await import(
          '@features/mapFeaturesExport/model/buildExportFeatureCollection.js'
        );

        const geojson = await buildExportFeatureCollection({
          getState,
          include: {
            drawingLines: true,
            drawingAreas: true,
            drawingPoints: true,
            objects: true,
            plannedRoute: true,
            tracking: true,
            search: true,
          },
          pointMode: { props: true },
          options: { route: 'active', trackingPoints: false },
        });

        target.postMessage(
          { type: 'freemap:features', geojson },
          RELIEF_ORIGIN,
        );
      } catch (err) {
        dispatch(
          toastsAdd({
            messageKey: 'general.operationError',
            messageParams: { err },
            style: 'danger',
          }),
        );
      }
    },
    { signal: AbortSignal.timeout(600_000) },
  );
}
