import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const de: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Melden',
  title: 'Inhalt melden',
  intro:
    'Melden Sie Inhalte, die rechtswidrig sind oder nicht hierher gehören. Die Moderatoren prüfen sie.',
  details: 'Einzelheiten',
  email: 'E-Mail für eine Antwort',
  send: 'Meldung senden',
  sent: 'Vielen Dank. Die Meldung wurde an die Moderatoren gesendet.',
  tooMany:
    'Zu viele Meldungen von dieser Adresse. Bitte versuchen Sie es später erneut.',
};

export default de;
