import { HttpError, httpRequest } from '@app/httpRequest.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { loadContentReportMessages } from '../translations/loadContentReportMessages.js';
import { contentReportSend } from './actions.js';

export const contentReportSendProcessor: Processor<typeof contentReportSend> = {
  actionCreator: contentReportSend,
  errorKey: 'general.operationError',
  async handle({ getState, dispatch, action }) {
    const { target, targetId, text, email } = action.payload;

    try {
      await httpRequest({
        getState,
        method: 'POST',
        url: '/reports',
        data: {
          target,
          targetId: String(targetId),
          text: text.trim() || undefined,
          email: email?.trim() || undefined,
          webBaseUrl: location.origin,
        },
        expectedStatus: 204,
        cancelActions: [],
      });
    } catch (err) {
      if (err instanceof HttpError && err.status === 429) {
        dispatch(
          toastsAdd({
            id: 'contentReport',
            style: 'warning',
            messageKey: 'tooMany',
            messageLoader: loadContentReportMessages,
          }),
        );

        return;
      }

      throw err;
    }

    trackMatomo(['trackEvent', 'Report', 'send', target]);

    dispatch(
      toastsAdd({
        id: 'contentReport',
        style: 'success',
        timeout: 5000,
        messageKey: 'sent',
        messageLoader: loadContentReportMessages,
      }),
    );
  },
};
