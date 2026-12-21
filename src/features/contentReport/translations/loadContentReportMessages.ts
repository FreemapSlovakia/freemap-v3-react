import type { ContentReportMessages } from './ContentReportMessages.js';

let cache: ContentReportMessages | undefined;

let cacheLang: string | undefined;

/** For the processor's toasts; components use `useContentReportMessages`. */
export async function loadContentReportMessages(
  language: string,
): Promise<ContentReportMessages> {
  if (cacheLang !== language) {
    cache = (
      await import(
        /* webpackChunkName: "content-report-translation-[request]" */
        `./${language}.messages.tsx`
      )
    ).default;

    cacheLang = language;
  }

  return cache as ContentReportMessages;
}
