import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const it: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Segnala',
  title: 'Segnala contenuto',
  intro:
    'Segnali i contenuti illegali o fuori luogo. I moderatori li esamineranno.',
  details: 'Dettagli',
  email: 'E-mail per la risposta',
  send: 'Invia segnalazione',
  sent: 'Grazie. La segnalazione è stata inviata ai moderatori.',
  tooMany: 'Troppe segnalazioni da questo indirizzo. Riprovi più tardi.',
};

export default it;
