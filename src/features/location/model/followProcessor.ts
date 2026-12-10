import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { mapControllerPromise } from '@features/map/mapController.js';
import { mapRefocus } from '@features/map/model/actions.js';
import { setLocation } from './actions.js';

/**
 * Keeps the map on the position while `gpsTracked` holds — whoever supplied the
 * fix. It follows the fix rather than the fix's source, so the GPS recorder
 * feeding `setLocation` moves the map exactly as the browser's own watch does.
 *
 * Grabbing the map ends the following: `mapStateHandler` clears `gpsTracked` on
 * a user drag, and this then leaves the map alone until it is set again.
 */
export const followLocationProcessor: Processor<typeof setLocation> = {
  actionCreator: setLocation,
  statePredicate: (state) =>
    state.map.gpsTracked && state.map.followedDevice === null,
  handle: async ({ getState, dispatch, action }) => {
    // At the zoom the map is headed to, which the store already holds.
    const { lat, lon } = (await mapControllerPromise).wholePixel(
      action.payload,
      getState().map.zoom,
    );

    dispatch(mapRefocus({ lat, lon, gpsTracked: true }));
  },
};
