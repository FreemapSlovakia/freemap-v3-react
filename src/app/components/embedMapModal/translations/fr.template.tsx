import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const fr: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Insérez le code HTML suivant dans votre page :',
  example: 'Le résultat ressemblera à ceci :',
  examples: 'Autres exemples de cartes intégrées',
  dimensions: 'Dimensions',
  height: 'Hauteur',
  intro:
    'La carte intégrée montre votre carte telle qu’elle est maintenant : sa vue et ses cartes, ainsi que ce que vous y avez ajouté, comme un dessin, un itinéraire planifié ou une trace. Préparez d’abord la carte, puis copiez le code.',
  pickLocation: 'Cliquez sur la carte pour choisir un lieu',
  width: 'Largeur',
  enableFeatures: 'Activer les fonctions',
  enableSearch: 'Recherche',
  enableMapSwitch: 'Changement de couche de la carte',
  enableLocateMe: 'Me localiser',
  enableLegend: 'Légende de la coloration',
  enableLookup: 'Panneau du résultat',
  enableMapViewMenu: 'Menu 3D et globe',
  content: 'Afficher sur la carte',
  switchMaps: 'Cartes du changement de couche',
  addMap: 'Ajouter une carte',
  layerToolbars: 'Barres des couches (visibilité, radar, photos, événements)',
  toolbarsFull: 'Complètes',
  toolbarsMinimal: 'Nom seul',
  toolbarsNone: 'Aucune',
  viewshedFreeTier: ({ extent }) =>
    `Les visiteurs ne sont pas connectés : la visibilité est calculée pour eux à ${extent}, comme sans premium.`,
};

export default fr;
