import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const fr: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    "Signalez un problème dans l'application ou sur la carte, une mauvaise traduction, ou proposez une amélioration. Le message sera envoyé à l'équipe Freemap.",
  kind: 'Catégorie de la remarque',
  kinds: {
    mapData: 'Problème dans les données de la carte',
    mapAppearance: 'Apparence de la carte',
    app: "Problème dans l'application",
    translation: 'Traduction',
    idea: 'Idée ou amélioration',
    other: 'Autre',
  },
  osmHint:
    'La plupart des données de la carte proviennent d’OpenStreetMap. Vous pouvez les y corriger vous-même ou laisser une note aux contributeurs locaux.',
  osmEdit: 'Modifier la carte dans OpenStreetMap',
  osmNote: 'Ajouter une note dans OpenStreetMap',
  translationHint:
    'Une partie de la traduction a été faite automatiquement. Veuillez citer le texte erroné et en proposer un meilleur.',
  description: 'Description',
  screenshots: "Captures d'écran",
  screenshotsHint:
    'Jusqu’à 3 images. Elles peuvent aussi être collées (Ctrl+V) ou déposées ici.',
  addScreenshot: 'Ajouter une image',
  email: 'E-mail pour la réponse',
  noEmailHint: 'Sans adresse e-mail, nous ne pouvons pas vous répondre.',
  attached:
    "Le message comprend aussi le lien vers la vue actuelle de la carte, le navigateur, la langue et la taille de l'écran.",
  send: 'Envoyer',
  sent: 'Merci. Le message a été envoyé.',
  tooMany:
    'Trop de messages depuis cette adresse. Veuillez réessayer plus tard.',
};

export default fr;
