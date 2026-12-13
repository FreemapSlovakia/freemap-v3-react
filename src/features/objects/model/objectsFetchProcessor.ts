import { clearMapFeatures, selectFeature } from '@app/store/actions.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import type { RootState } from '@app/store/store.js';
import { mapControllerPromise } from '@features/map/mapController.js';
import { mapEngine } from '@features/map/mapEngine.js';
import { mapRefocus } from '@features/map/model/actions.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { featureIdsEqual } from '@shared/types/featureId.js';
import { fetchObjects } from '../objectsQuery.js';
import { loadObjectsMessages } from '../translations/loadObjectsMessages.js';
import {
  type ObjectsResult,
  objectsRelease,
  objectsSetFilter,
  objectsSetResult,
} from './actions.js';

// CSS pixels² per object, and the most. MapLibre draws markers on its canvas,
// up to what the objects API takes (`freemap-osm-api`, `features.ts`); each
// Leaflet marker is a React root of its own, paid for on every pan.
const { area, most } =
  mapEngine === 'maplibre'
    ? { area: 800, most: 2000 }
    : { area: 2500, most: 1200 };

/**
 * As many as the viewport can hold without turning into a wall of markers.
 * Read per fetch, since the window can be resized.
 */
function objectLimit() {
  return Math.min(
    Math.max(
      Math.round((window.innerHeight * window.innerWidth) / area / 10) * 10,
      // A viewport small enough to round to zero is still a viewport.
      10,
    ),
    most,
  );
}

const minZoom = 8;

/** A fresh result, still holding the selected object wherever it fell out. */
function keepSelected(
  state: RootState,
  objects: ObjectsResult[],
): ObjectsResult[] {
  const { selection } = state.main;

  if (
    selection?.type !== 'objects' ||
    objects.some((o) => featureIdsEqual(o.id, selection.id))
  ) {
    return objects;
  }

  const selected = state.objects.objects.find((o) =>
    featureIdsEqual(o.id, selection.id),
  );

  return selected ? [...objects, selected] : objects;
}

/**
 * Lets go of an object kept only for being selected, once it no longer is and
 * no search would show it: off the view, or below the zoom objects need.
 */
export const objectsReleaseProcessor: Processor = {
  stateChangePredicate: (state) => state.main.selection,
  handle: async ({ dispatch, getState, prevState }) => {
    const prev = prevState.main.selection;

    if (prev?.type !== 'objects') {
      return;
    }

    const state = getState();

    const { selection } = state.main;

    if (
      selection?.type === 'objects' &&
      featureIdsEqual(selection.id, prev.id)
    ) {
      return;
    }

    const object = state.objects.objects.find((o) =>
      featureIdsEqual(o.id, prev.id),
    );

    if (!object) {
      return;
    }

    const controller = await mapControllerPromise;

    if (state.map.zoom >= minZoom && controller.isVisible(object.coords)) {
      return;
    }

    // Not a new result, which would let go of a POI a link awaits.
    dispatch(objectsRelease(object.id));
  },
};

export const objectsChangePredicateProcessor: Processor = {
  actionCreator: objectsSetFilter,
  stateChangePredicate: (state) => state.objects.active.join('\n'),
  handle: ({ getState }) => {
    trackMatomo([
      'trackEvent',
      'Objects',
      'search',
      getState().objects.active.toSorted().join(','),
    ]);
  },
};

/** What the objects are fetched for; a fetch is superseded when it changes. */
const objectsKey = (state: RootState) =>
  [state.map.lat, state.map.lon, state.map.zoom, ...state.objects.active].join(
    '\n',
  );

export const objectsFetchProcessor: Processor = {
  stateChangePredicate: objectsKey,
  handle: async ({ dispatch, getState, prevState, toastError }) => {
    // Only moving the map keeps the selected object: a filter that no longer
    // asks for it lets it go.
    const moved =
      prevState.objects.active.join('\n') ===
      getState().objects.active.join('\n');

    const keep = (objects: ObjectsResult[]) =>
      moved ? keepSelected(getState(), objects) : objects;

    try {
      const active = getState().objects.active;

      if (active.length === 0) {
        if (getState().objects.objects.length > 0) {
          dispatch(objectsSetResult([]));
        }

        return;
      }

      if (getState().map.zoom < minZoom) {
        const om = await loadObjectsMessages(getState().l10n.language);

        setTimeout(() => {
          dispatch(
            toastsAdd({
              id: 'objects.lowZoomAlert',
              messageKey: 'lowZoomAlert.message',
              messageParams: { minZoom },
              messageLoader: loadObjectsMessages,
              style: 'warning',
              actions: [
                {
                  name: om.lowZoomAlert.zoom,
                  action: [mapRefocus({ zoom: minZoom })],
                },
              ],
              cancelType: [
                clearMapFeatures.type,
                mapRefocus.type,
                objectsSetFilter.type,
              ],
            }),
          );
        });

        dispatch(objectsSetResult(keep([])));

        return;
      }

      const [west, south, east, north] = (await mapControllerPromise).bounds();

      const limit = objectLimit();

      const { objects, truncated } = await fetchObjects(
        {
          active,
          bounds: { south, west, north, east },
          limit,
        },
        {
          getState,
          cancelActions: [clearMapFeatures],
          stateChangePredicate: objectsKey,
        },
      );

      if (truncated) {
        dispatch(
          toastsAdd({
            id: 'objects.tooManyPoints',
            messageKey: 'tooManyPoints',
            messageParams: { limit },
            messageLoader: loadObjectsMessages,
            style: 'warning',
            cancelType: [
              clearMapFeatures.type,
              mapRefocus.type,
              objectsSetFilter.type,
            ],
          }),
        );
      }

      dispatch(objectsSetResult(keep(objects)));
    } catch (err) {
      // Coalesce the storm of identical failures while panning into one toast.
      await toastError(err, loadObjectsMessages, 'fetchingError', 'objects');
    }
  },
};

/** Selects the POI a link named once the layer has it (`objectsAwaitSelection`). */
export const objectsAwaitedSelectionProcessor: Processor = {
  // By identity: the objects only while one is awaited, null otherwise.
  stateChangePredicate: (state) =>
    state.objects.awaitedSelection && state.objects.objects,
  handle: ({ getState, dispatch }) => {
    const { awaitedSelection, objects } = getState().objects;

    if (
      awaitedSelection &&
      objects.some((object) => featureIdsEqual(object.id, awaitedSelection))
    ) {
      dispatch(selectFeature({ type: 'objects', id: awaitedSelection }));
    }
  },
};
