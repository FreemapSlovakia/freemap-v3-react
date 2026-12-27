import type { FeedbackKind } from '../model/actions.js';

export type FeedbackMessages = {
  intro: string;
  kind: string;
  kinds: Record<FeedbackKind, string>;
  /** Shown for `mapData`: most of the map is OpenStreetMap, fixed there. */
  osmHint: string;
  /** Opens the iD editor at the current view. */
  osmEdit: string;
  osmNote: string;
  /** Shown for `translation`: what to quote so the string can be found. */
  translationHint: string;
  description: string;
  screenshots: string;
  /** How to add one: the picker, a paste or a drop. */
  screenshotsHint: string;
  addScreenshot: string;
  /** Asked only where the account has no confirmed address to answer at. */
  email: string;
  noEmailHint: string;
  /** What goes along besides what the form shows. */
  attached: string;
  send: string;
  sent: string;
  tooMany: string;
};
