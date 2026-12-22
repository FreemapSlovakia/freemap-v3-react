import { httpRequest } from '@app/httpRequest.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { authSetUser } from '@features/auth/model/actions.js';
import { loadMapSettingsMessages } from '@features/mapSettings/translations/loadMapSettingsMessages.js';
import { getEffectiveChosenLanguage } from '@shared/langUtils.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { setLanguage, setMessages } from '../messagesStore.js';
import { l10nSetChosenLanguage, l10nSetLanguage } from './actions.js';

export const l10nSetLanguageProcessor: Processor = {
  actionCreator: [l10nSetChosenLanguage, authSetUser],
  handle: async ({ dispatch, getState, action, toastError }) => {
    try {
      const { chosenLanguage } = getState().l10n;

      if (l10nSetChosenLanguage.match(action)) {
        trackMatomo([
          'trackEvent',
          'Language',
          'set',
          chosenLanguage ?? 'auto',
        ]);
      }

      const language = getEffectiveChosenLanguage(chosenLanguage);

      const { default: messages } = await import(
        /* webpackChunkName: "translation-[request]" */
        `@/translations/${language}.messages.tsx`
      );

      // A later choice (e.g. `lang=` after the startup's) loads its own; an
      // earlier one arriving last must not overwrite it.
      if (
        getEffectiveChosenLanguage(getState().l10n.chosenLanguage) !== language
      ) {
        return;
      }

      setMessages(messages);

      setLanguage(language);

      dispatch(l10nSetLanguage(language));

      document.documentElement.lang = language;

      if (
        l10nSetChosenLanguage.match(action) &&
        getState().auth.user &&
        !action.payload.noSave
      ) {
        await httpRequest({
          getState,
          method: 'PATCH',
          url: '/auth/settings',
          expectedStatus: 204,
          data: {
            language: chosenLanguage,
          },
        });
      }
    } catch (err) {
      await toastError(err, loadMapSettingsMessages, 'savingError');
    }
  },
};
