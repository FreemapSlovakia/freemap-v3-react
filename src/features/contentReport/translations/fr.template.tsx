import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const fr: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Signaler',
  title: 'Signaler un contenu',
  intro:
    'Signalez les contenus illégaux ou qui n’ont pas leur place ici. Les modérateurs les examineront.',
  details: 'Détails',
  email: 'E-mail pour la réponse',
  send: 'Envoyer le signalement',
  sent: 'Merci. Le signalement a été envoyé aux modérateurs.',
  tooMany:
    'Trop de signalements depuis cette adresse. Veuillez réessayer plus tard.',
};

export default fr;
