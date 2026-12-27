import type { FeedbackMessages } from './FeedbackMessages.js';

const en: FeedbackMessages = {
  intro:
    'Report a problem in the app or on the map, a poor translation, or share an idea for an improvement. The message goes to the Freemap team.',
  kind: 'Feedback category',
  kinds: {
    mapData: 'Problem in map data',
    mapAppearance: 'Map appearance',
    app: 'Problem in the application',
    translation: 'Translation',
    idea: 'Idea or improvement',
    other: 'Other',
  },
  osmHint:
    'Most of the map data comes from OpenStreetMap. You can fix it there yourself, or leave a note for the local mappers.',
  osmEdit: 'Edit the map in OpenStreetMap',
  osmNote: 'Add a note to OpenStreetMap',
  translationHint:
    'Parts of the translation were made by machine. Please quote the wrong text and suggest a better one.',
  description: 'Description',
  screenshots: 'Screenshots',
  screenshotsHint:
    'Up to 3 images. They can also be pasted (Ctrl+V) or dropped here.',
  addScreenshot: 'Add an image',
  email: 'Email for a reply',
  noEmailHint: 'Without an email address, we cannot reply to you.',
  attached:
    'The message also includes the link to the current view of the map, the browser, the language and the screen size.',
  send: 'Send',
  sent: 'Thank you. The message has been sent.',
  tooMany: 'Too many messages from this address. Please try again later.',
};

export default en;
