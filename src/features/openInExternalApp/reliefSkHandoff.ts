import type { RootState } from '@app/store/store.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import type { Dispatch } from 'redux';

const RELIEF_ORIGIN = 'https://relief.sk';

/** The window name relief.sk is opened under, so a later opening reuses its tab. */
export const RELIEF_WINDOW_NAME = 'relief.sk';

let previous: AbortController | undefined;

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
  previous?.abort();

  const controller = new AbortController();

  previous = controller;

  // No `AbortSignal.any`: core-js doesn't polyfill it.
  const timeout = window.setTimeout(() => controller.abort(), 600_000);

  controller.signal.addEventListener('abort', () => clearTimeout(timeout));

  async function send() {
    try {
      const { buildExportFeatureCollection } = await import(
        '@features/mapFeaturesExport/model/buildExportFeatureCollection.js'
      );

      // Unstyled drawn lines and areas in the map's default color, width and fill.
      const style = getState().trackViewerSettings.style;

      // TODO: unstyled imported features the drawing form can't hold, and areas
      // while the default fill is cleared, get relief.sk's defaults, not the map's.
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
        options: {
          route: 'active',
          trackingPoints: false,
          lineColorFallback: style.color,
          lineWidthFallback: style.width,
          areaFillFallback: style.fillColor || undefined,
        },
      });

      // A later opening's data must not be overwritten by this older one.
      if (!controller.signal.aborted) {
        target.postMessage(
          { type: 'freemap:features', geojson },
          RELIEF_ORIGIN,
        );
      }
    } catch (err) {
      dispatch(
        toastsAdd({
          messageKey: 'general.operationError',
          messageParams: { err },
          style: 'danger',
        }),
      );
    }
  }

  window.addEventListener(
    'message',
    (e) => {
      if (
        e.source === target &&
        e.origin === RELIEF_ORIGIN &&
        e.data?.type === 'freemap:ready'
      ) {
        send();
      }
    },
    { signal: controller.signal },
  );

  // A reused tab whose URL changes only in its hash doesn't reload and so
  // doesn't ask; a tab still loading drops this, as it isn't relief.sk yet.
  send();
}
