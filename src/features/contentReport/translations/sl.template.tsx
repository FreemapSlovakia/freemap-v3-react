import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const sl: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Prijavi',
  title: 'Prijava vsebine',
  intro:
    'Prijavite vsebino, ki je nezakonita ali ne sodi sem. Moderatorji jo bodo pregledali.',
  details: 'Podrobnosti',
  email: 'E-pošta za odgovor',
  send: 'Pošlji prijavo',
  sent: 'Hvala. Prijava je bila poslana moderatorjem.',
  tooMany: 'Preveč prijav s tega naslova. Poskusite znova pozneje.',
};

export default sl;
