import { httpRequest, isNetworkError } from '@app/httpRequest.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import {
  mapSettingsRevision,
  mapSettingsUnsaved,
} from '@features/map/model/processors/mapSettingsSaveProcessor.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { loadAuthMessages } from '../../translations/loadAuthMessages.js';
import { authInit, authSetUser } from '../actions.js';
import { parseUser } from '../parseUser.js';
import type { User } from '../types.js';

function track(id: number | undefined) {
  trackMatomo(id === undefined ? ['resetUserId'] : ['setUserId', String(id)]);

  trackMatomo(['trackPageView']);

  trackMatomo(['appendToTrackingUrl', '']);
}

export const authTrackProcessor: Processor = {
  stateChangePredicate: (state) => state.auth.user?.id,
  handle({ getState }) {
    track(getState().auth.user?.id);
  },
};

export const authInitProcessor: Processor = {
  actionCreator: authInit,
  async handle({ getState, dispatch, toastError }) {
    try {
      const { user } = getState().auth;

      track(user?.id);

      if (user) {
        const revisionBefore = mapSettingsRevision();

        try {
          const res = await httpRequest({
            getState,
            url: '/auth/validate',
            method: 'POST',
            expectedStatus: [200, 401],
            cancelActions: [],
          });

          const ok = res.status === 200;

          let user: User | null;

          if (ok) {
            user = parseUser(await res.json());

            // A change not saved yet, or saved after the server read its copy:
            // the store is newer, and that change's save sends it.
            // TODO: `maxZoom` saved from the settings modal isn't counted.
            if (
              mapSettingsUnsaved() ||
              mapSettingsRevision() !== revisionBefore
            ) {
              user = { ...user, settings: undefined };
            }
          } else {
            user = null;
          }

          dispatch(authSetUser(user));
        } catch (err) {
          // Neither a network failure (offline, or the server unreachable) nor a
          // server/parse error can disprove the cached session, so it stands
          // either way; only the latter is worth reporting. Resolving the check
          // is what matters: everything that waits for `auth.validated` — loading
          // and restoring a map — resumes only once it is set, and a failure that
          // left it unset would hold the map open forever.
          dispatch(authSetUser(user));

          if (!isNetworkError(err)) {
            await toastError(err, loadAuthMessages, 'verifyError', 'lcd');
          }
        }
      }
    } catch (err) {
      await toastError(err, loadAuthMessages, 'verifyError', 'lcd');
    }
  },
};
