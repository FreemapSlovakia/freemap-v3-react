import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { cancellableDelay } from '@shared/cancelRegister.js';
import { loadRoutePlannerMessages } from '../../translations/loadRoutePlannerMessages.js';
import { routePlannerColorizeBy, routePlannerSetSun } from '../actions.js';
import {
  fetchSun,
  routeSunKey,
  routeSunSelector,
  sunSamples,
} from '../routeSun.js';
import { legStops } from '../schedule.js';

/** A departure is typed digit by digit. */
const DEBOUNCE_MS = 500;

/** What is being computed: one answer serves all the sun modes. */
let computing: string | undefined;

/** Computes the sun along the route while a colorize mode shows it. */
export const routeSunProcessor: Processor = {
  stateChangePredicate: routeSunKey,
  // Picking another sun mode tries again after a failure.
  actionCreator: routePlannerColorizeBy,
  predicatesOperation: 'OR',
  handle: async ({ getState, dispatch, prevState, toastError }) => {
    const key = routeSunKey(getState());

    if (
      key === undefined ||
      key === computing ||
      routeSunSelector(getState())
    ) {
      return;
    }

    computing = key;

    const cancel = { cancelActions: [], stateChangePredicate: routeSunKey };

    try {
      await cancellableDelay(
        routeSunKey(prevState) === undefined ? 0 : DEBOUNCE_MS,
        cancel,
      );

      const { alternatives, activeAlternativeIndex, departure, mode, points } =
        getState().routePlanner;

      const alternative = alternatives[activeAlternativeIndex];

      if (!alternative || departure === null) {
        return;
      }

      const samples = sunSamples(
        alternative,
        legStops(mode, points),
        departure,
      );

      if (samples.length > 0) {
        dispatch(
          routePlannerSetSun({
            key,
            ...(await fetchSun(samples, getState, cancel)),
          }),
        );
      }
    } catch (err) {
      await toastError(
        err,
        loadRoutePlannerMessages,
        'sunError',
        'routePlanner.sun',
      );
    } finally {
      if (computing === key) {
        computing = undefined;
      }
    }
  },
};
