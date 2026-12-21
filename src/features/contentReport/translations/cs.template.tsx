import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const cs: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Nahlásit',
  title: 'Nahlášení obsahu',
  intro:
    'Nahlaste obsah, který je nezákonný nebo sem nepatří. Moderátoři ho posoudí.',
  details: 'Podrobnosti',
  email: 'E-mail pro odpověď',
  send: 'Odeslat hlášení',
  sent: 'Děkujeme. Hlášení bylo odesláno moderátorům.',
  tooMany:
    'Z této adresy přišlo příliš mnoho hlášení. Zkuste to prosím později.',
};

export default cs;
