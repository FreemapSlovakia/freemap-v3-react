import type { FeedbackMessages } from './FeedbackMessages.js';

let cache: FeedbackMessages | undefined;

let cacheLang: string | undefined;

/** For the processor's toasts; components use `useFeedbackMessages`. */
export async function loadFeedbackMessages(
  language: string,
): Promise<FeedbackMessages> {
  if (cacheLang !== language) {
    cache = (
      await import(
        /* webpackChunkName: "feedback-translation-[request]" */
        `./${language}.messages.tsx`
      )
    ).default;

    cacheLang = language;
  }

  return cache as FeedbackMessages;
}
