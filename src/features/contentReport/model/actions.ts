import { createAction } from '@reduxjs/toolkit';
import z from 'zod';

export const ReportTargetSchema = z.enum([
  'picture',
  'wikimedia',
  'pictureComment',
  'wikimediaComment',
  'event',
  'eventComment',
  'user',
  'map',
]);

export type ReportTarget = z.infer<typeof ReportTargetSchema>;

export type ReportRef = { target: ReportTarget; targetId: string | number };

/** A photo by the viewer's id: a Commons one's is its negated pageId. */
export const pictureReport = (id: number): ReportRef =>
  id < 0
    ? { target: 'wikimedia', targetId: -id }
    : { target: 'picture', targetId: id };

/** A comment on a photo by the viewer's photo id. */
export const pictureCommentReport = (
  pictureId: number,
  commentId: number,
): ReportRef => ({
  target: pictureId < 0 ? 'wikimediaComment' : 'pictureComment',
  targetId: commentId,
});

/** Sends a report to the moderators. */
export const contentReportSend = createAction<
  ReportRef & { text: string; email?: string }
>('CONTENT_REPORT_SEND');
