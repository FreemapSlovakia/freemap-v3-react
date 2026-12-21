import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const pl: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Zgłoś',
  title: 'Zgłoszenie treści',
  intro:
    'Zgłaszać należy treści niezgodne z prawem lub niepasujące do serwisu. Moderatorzy je sprawdzą.',
  details: 'Szczegóły',
  email: 'E-mail do odpowiedzi',
  send: 'Wyślij zgłoszenie',
  sent: 'Dziękujemy. Zgłoszenie zostało wysłane do moderatorów.',
  tooMany: 'Zbyt wiele zgłoszeń z tego adresu. Prosimy spróbować później.',
};

export default pl;
