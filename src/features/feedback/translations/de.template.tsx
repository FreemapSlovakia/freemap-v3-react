import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const de: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Melden Sie ein Problem in der App oder auf der Karte oder eine schlechte Übersetzung, oder schlagen Sie eine Verbesserung vor. Die Nachricht geht an das Freemap-Team.',
  kind: 'Kategorie des Feedbacks',
  kinds: {
    mapData: 'Problem in den Kartendaten',
    mapAppearance: 'Kartendarstellung',
    app: 'Problem in der Anwendung',
    translation: 'Übersetzung',
    idea: 'Idee oder Verbesserung',
    other: 'Sonstiges',
  },
  osmHint:
    'Die meisten Kartendaten stammen aus OpenStreetMap. Dort können Sie sie selbst korrigieren oder einen Hinweis für die lokalen Mapper hinterlassen.',
  osmEdit: 'Karte in OpenStreetMap bearbeiten',
  osmNote: 'Hinweis in OpenStreetMap hinzufügen',
  translationHint:
    'Teile der Übersetzung sind maschinell entstanden. Bitte zitieren Sie den falschen Text und schlagen Sie einen besseren vor.',
  description: 'Beschreibung',
  screenshots: 'Bildschirmfotos',
  screenshotsHint:
    'Bis zu 3 Bilder. Sie lassen sich auch einfügen (Strg+V) oder hierher ziehen.',
  addScreenshot: 'Bild hinzufügen',
  email: 'E-Mail für eine Antwort',
  noEmailHint: 'Ohne E-Mail-Adresse können wir Ihnen nicht antworten.',
  attached:
    'Die Nachricht enthält außerdem den Link zur aktuellen Kartenansicht, den Browser, die Sprache und die Bildschirmgröße.',
  send: 'Senden',
  sent: 'Vielen Dank. Die Nachricht wurde gesendet.',
  tooMany:
    'Zu viele Nachrichten von dieser Adresse. Bitte versuchen Sie es später erneut.',
};

export default de;
