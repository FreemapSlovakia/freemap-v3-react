import { useLocalMessages } from '@features/l10n/l10nInjector.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const factory = (language: string) =>
  import(
    /* webpackChunkName: "content-report-translation-[request]" */
    `./${language}.messages.tsx`
  );

export function useContentReportMessages(): ContentReportMessages | undefined {
  return useLocalMessages<ContentReportMessages>(factory);
}
