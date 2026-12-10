import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { mapControllerPromise } from '@features/map/mapController.js';
import { mapRefocus } from '@features/map/model/actions.js';
import type { LatLon } from '@shared/types/common.js';
import { routePlannerSetFinish, routePlannerSetStart } from '../actions.js';

export const routePlannerRefocusMapProcessor: Processor<
  typeof routePlannerSetStart | typeof routePlannerSetFinish
> = {
  actionCreator: [routePlannerSetStart, routePlannerSetFinish],
  handle: async ({ dispatch, getState, action }) => {
    const {
      routePlanner: { points, finishOnly },
    } = getState();

    let focusPoint: LatLon | undefined;

    if (routePlannerSetStart.match(action)) {
      focusPoint = finishOnly ? undefined : points[0];
    } else if (routePlannerSetFinish.match(action)) {
      focusPoint = points.at(-1);
    }

    if (focusPoint && !(await mapControllerPromise).isVisible(focusPoint)) {
      dispatch(mapRefocus({ lat: focusPoint.lat, lon: focusPoint.lon }));
    }
  },
};
