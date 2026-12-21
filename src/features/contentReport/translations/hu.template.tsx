import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const hu: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Bejelentés',
  title: 'Tartalom bejelentése',
  intro:
    'Jelentse be a jogellenes vagy ide nem illő tartalmat. A moderátorok megvizsgálják.',
  details: 'Részletek',
  email: 'E-mail a válaszhoz',
  send: 'Bejelentés küldése',
  sent: 'Köszönjük. A bejelentést elküldtük a moderátoroknak.',
  tooMany:
    'Túl sok bejelentés érkezett erről a címről. Kérjük, próbálja újra később.',
};

export default hu;
