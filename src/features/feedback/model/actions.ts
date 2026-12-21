import { createAction } from '@reduxjs/toolkit';
import z from 'zod';

export const FeedbackKindSchema = z.enum([
  'mapData',
  'mapAppearance',
  'app',
  'translation',
  'idea',
  'other',
]);

export type FeedbackKind = z.infer<typeof FeedbackKindSchema>;

/** What the form watches in `state.progress` while it is being sent. */
export const FEEDBACK_PROGRESS_ID = 'feedback';

/** Sends feedback; the modal closes once it is delivered. */
export const feedbackSend = createAction<{
  kind: FeedbackKind;
  text: string;
  email?: string;
  images: File[];
}>('FEEDBACK_SEND');
