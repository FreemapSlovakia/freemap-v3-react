import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const fr: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Insérez le code HTML suivant dans votre page :',
  example: 'Le résultat ressemblera à ceci :',
  dimensions: 'Dimensions',
  height: 'Hauteur',
  width: 'Largeur',
  enableFeatures: 'Activer les fonctions',
  enableSearch: 'Recherche',
  enableMapSwitch: 'Changement de couche de la carte',
  enableLocateMe: 'Me localiser',
  enableLegend: 'Légende de la coloration',
  content: 'Afficher sur la carte',
  layerToolbars: 'Barres des couches (visibilité, radar, photos, événements)',
  toolbarsFull: 'Complètes',
  toolbarsMinimal: 'Nom seul',
  toolbarsNone: 'Aucune',
};

export default fr;
