import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const sk: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Nahlásiť',
  title: 'Nahlásenie obsahu',
  intro:
    'Nahláste obsah, ktorý je nezákonný alebo sem nepatrí. Moderátori ho posúdia.',
  details: 'Podrobnosti',
  email: 'E-mail pre odpoveď',
  send: 'Odoslať hlásenie',
  sent: 'Ďakujeme. Hlásenie bolo odoslané moderátorom.',
  tooMany: 'Z tejto adresy prišlo priveľa hlásení. Skúste to prosím neskôr.',
};

export default sk;
