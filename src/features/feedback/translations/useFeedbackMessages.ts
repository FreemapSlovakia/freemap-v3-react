import { useLocalMessages } from '@features/l10n/l10nInjector.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const factory = (language: string) =>
  import(
    /* webpackChunkName: "feedback-translation-[request]" */
    `./${language}.messages.tsx`
  );

export function useFeedbackMessages(): FeedbackMessages | undefined {
  return useLocalMessages<FeedbackMessages>(factory);
}
