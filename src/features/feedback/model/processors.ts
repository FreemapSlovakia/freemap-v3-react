import { HttpError, httpRequest } from '@app/httpRequest.js';
import { setActiveModal } from '@app/store/actions.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import {
  startProgress,
  stopProgress,
} from '@features/progress/model/actions.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { shrinkImage } from '../shrinkImage.js';
import { loadFeedbackMessages } from '../translations/loadFeedbackMessages.js';
import { FEEDBACK_PROGRESS_ID, feedbackSend } from './actions.js';

export const feedbackSendProcessor: Processor<typeof feedbackSend> = {
  actionCreator: feedbackSend,
  errorKey: 'general.operationError',
  async handle({ getState, dispatch, action }) {
    const { kind, text, email, images } = action.payload;

    const { language } = getState().l10n;

    dispatch(startProgress(FEEDBACK_PROGRESS_ID));

    try {
      const formData = new FormData();

      formData.append('kind', kind);

      formData.append('text', text.trim());

      if (email?.trim()) {
        formData.append('email', email.trim());
      }

      // A long drawing or route can outgrow what the API stores.
      formData.append('url', location.href.slice(0, 65_535));

      formData.append('language', language);

      formData.append(
        'screen',
        `${screen.width}×${screen.height}@${devicePixelRatio}, window ${innerWidth}×${innerHeight}`,
      );

      formData.append('webBaseUrl', location.origin);

      for (const image of images) {
        formData.append('image', await shrinkImage(image));
      }

      try {
        await httpRequest({
          getState,
          method: 'POST',
          url: '/feedback',
          body: formData,
          expectedStatus: 204,
          cancelActions: [],
        });
      } catch (err) {
        if (err instanceof HttpError && err.status === 429) {
          dispatch(
            toastsAdd({
              id: 'feedback',
              style: 'warning',
              messageKey: 'tooMany',
              messageLoader: loadFeedbackMessages,
            }),
          );

          return;
        }

        throw err;
      }
    } finally {
      dispatch(stopProgress(FEEDBACK_PROGRESS_ID));
    }

    trackMatomo(['trackEvent', 'Feedback', 'send', kind]);

    // The form may have been closed meanwhile, and another modal opened.
    if (getState().main.activeModal?.type === 'feedback') {
      dispatch(setActiveModal(null));
    }

    dispatch(
      toastsAdd({
        id: 'feedback',
        style: 'success',
        timeout: 5000,
        messageKey: 'sent',
        messageLoader: loadFeedbackMessages,
      }),
    );
  },
};
